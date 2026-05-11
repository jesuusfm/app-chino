from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime, timedelta, date
import random
import json
import os

from database import get_db
from models import User, LearnedWord, Attempt, DailyProgress, DailySessionWord, UserSettings
from schemas import (
    SessionQueueResponse, AttemptCreate, AttemptResponse,
    DailyProgressResponse, StatsResponse, WordCreate, WordResponse,
    UserSettingsResponse, UserSettingsUpdate
)
from spaced_repetition import calculate_next_review, get_next_review_date

router = APIRouter()

# Path to HSK data - corrected to point to frontend src folder
HSK_DATA_PATH = os.path.join(os.path.dirname(__file__), "..", "..", "src", "data", "hsk.json")
HSK_LEVELS_ORDER = ["new-1", "new-2", "new-3", "new-4", "new-5", "new-6"]

def load_hsk_data():
    """Load HSK vocabulary data"""
    with open(HSK_DATA_PATH, 'r', encoding='utf-8') as f:
        return json.load(f)

def get_or_create_user(db: Session, username: str = "default") -> User:
    """Get or create a user"""
    user = db.query(User).filter(User.username == username).first()
    if not user:
        user = User(username=username)
        db.add(user)
        db.commit()
        db.refresh(user)
    return user

def get_or_create_daily_progress(db: Session, user_id: int) -> DailyProgress:
    today = datetime.utcnow().date()
    start_of_day = datetime.combine(today, datetime.min.time())
    end_of_day = datetime.combine(today, datetime.max.time())
    
    # Get today's progress
    progress = db.query(DailyProgress).filter(
        DailyProgress.user_id == user_id,
        DailyProgress.date >= start_of_day,
        DailyProgress.date <= end_of_day
    ).first()
    
    if not progress:
        # Get yesterday's progress to calculate streak
        yesterday = today - timedelta(days=1)
        yesterday_start = datetime.combine(yesterday, datetime.min.time())
        yesterday_end = datetime.combine(yesterday, datetime.max.time())
        
        yesterday_progress = db.query(DailyProgress).filter(
            DailyProgress.user_id == user_id,
            DailyProgress.date >= yesterday_start,
            DailyProgress.date <= yesterday_end
        ).first()
        
        # Calculate day_streak
        if yesterday_progress and (yesterday_progress.new_words_today > 0 or yesterday_progress.reviews_today > 0):
            # User was active yesterday, increment streak
            new_streak = (yesterday_progress.day_streak or 0) + 1
        else:
            # User wasn't active yesterday, reset streak to 0 (will become 1 when they study today)
            new_streak = 0
        
        # Create new progress entry for today with reset counters
        progress = DailyProgress(
            user_id=user_id,
            date=datetime.utcnow(),
            new_words_today=0,  # Always start at 0 for new day
            reviews_today=0,
            correct_today=0,
            day_streak=new_streak
        )
        db.add(progress)
        db.flush()
    
    return progress

def auto_add_new_words(db: Session, user: User, count: int) -> List[LearnedWord]:
    if count <= 0:
        return []
    learned = db.query(LearnedWord.word_simplified).filter(
        LearnedWord.user_id == user.id
    ).all()
    learned_set = {w.word_simplified for w in learned}
    hsk_data = load_hsk_data()
    new_words = []
    for level in HSK_LEVELS_ORDER:
        if len(new_words) >= count:
            break
        for word in hsk_data:
            if level not in word.get('level', []) or not word.get('forms'):
                continue
            simplified = word.get('simplified')
            if not simplified or simplified in learned_set:
                continue
            # Get pinyin and meaning from ALL forms
            all_meanings = []
            pinyins = []
            
            for form in word['forms']:
                # Collect pinyin from each form
                transcriptions = form.get('transcriptions', {}) or {}
                if isinstance(transcriptions, dict):
                    form_pinyin = transcriptions.get('pinyin', '')
                    if form_pinyin and form_pinyin not in pinyins:
                        pinyins.append(form_pinyin)
                
                # Collect meanings from each form
                form_meanings = form.get('meanings', []) or []
                if isinstance(form_meanings, list):
                    for m in form_meanings:
                        if m not in all_meanings:
                            all_meanings.append(m)
            
            pinyin = ', '.join(pinyins) if pinyins else ''
            meaning = '; '.join(all_meanings[:5]) if all_meanings else 'Sin definición'
            new_word = LearnedWord(
                user_id=user.id,
                word_simplified=simplified,
                word_pinyin=pinyin,
                word_meaning=meaning,
                hsk_level=level,
                next_review=datetime.utcnow(),
                repetitions=0,
                interval=1,
                easiness_factor=2.5
            )
            db.add(new_word)
            db.flush()
            learned_set.add(simplified)
            new_words.append(new_word)
            if len(new_words) >= count:
                break
    return new_words

def ensure_daily_session(db: Session, user: User):
    today = datetime.utcnow().date()
    existing = db.query(DailySessionWord).filter(
        DailySessionWord.user_id == user.id,
        DailySessionWord.session_date == today
    ).count()
    if existing > 0:
        return
    
    # Get user settings for daily limit
    user_settings = get_or_create_user_settings(db, user.id)
    daily_limit = user_settings.daily_new_words_limit
    
    progress = get_or_create_daily_progress(db, user.id)
    remaining_new_slots = max(0, daily_limit - progress.new_words_today)
    new_words = auto_add_new_words(db, user, remaining_new_slots)
    progress.new_words_today += len(new_words)
    for word in new_words:
        session_entry = DailySessionWord(
            user_id=user.id,
            word_id=word.id,
            session_date=today,
            goal_reviews_today=4,
            times_reviewed_today=0,
            is_new=True
        )
        db.add(session_entry)
    review_words = db.query(LearnedWord).filter(
        LearnedWord.user_id == user.id,
        LearnedWord.is_mastered == False,
        LearnedWord.repetitions > 0,
        LearnedWord.next_review <= datetime.utcnow()
    ).order_by(LearnedWord.next_review.asc()).limit(6).all()
    for word in review_words:
        session_entry = DailySessionWord(
            user_id=user.id,
            word_id=word.id,
            session_date=today,
            goal_reviews_today=3,
            times_reviewed_today=0,
            is_new=False
        )
        db.add(session_entry)
    db.commit()

def build_session_queue(db: Session, user: User) -> SessionQueueResponse:
    today = datetime.utcnow().date()
    entries = db.query(DailySessionWord).join(LearnedWord).filter(
        DailySessionWord.user_id == user.id,
        DailySessionWord.session_date == today
    ).all()
    queue = []
    new_count = sum(1 for entry in entries if entry.is_new)
    review_count = len(entries) - new_count
    total_remaining = 0
    for entry in entries:
        remaining = max(0, entry.goal_reviews_today - entry.times_reviewed_today)
        total_remaining += remaining
        if remaining <= 0 or not entry.word:
            continue
        for _ in range(remaining):
            queue.append({
                'session_word_id': entry.id,
                'word_id': entry.word.id,
                'id': entry.word.id,
                'word_simplified': entry.word.word_simplified,
                'word_pinyin': entry.word.word_pinyin,
                'word_meaning': entry.word.word_meaning,
                'hsk_level': entry.word.hsk_level,
                'is_new': entry.is_new,
                'goal_reviews_today': entry.goal_reviews_today,
                'times_reviewed_today': entry.times_reviewed_today,
                'remaining_reviews': remaining
            })
    random.shuffle(queue)
    return SessionQueueResponse(
        session_date=today,
        words=queue,
        new_words_count=new_count,
        review_words_count=review_count,
        total_remaining=total_remaining
    )

@router.get("/daily-words", response_model=SessionQueueResponse)
async def get_daily_words(username: str = "default", db: Session = Depends(get_db)):
    """
    Get today's flashcard queue using the new scheduler.
    """
    user = get_or_create_user(db, username)
    ensure_daily_session(db, user)
    return build_session_queue(db, user)

@router.get("/all-learned", response_model=List[WordResponse])
async def get_all_learned_words(username: str = "default", db: Session = Depends(get_db)):
    """
    Get ALL learned words for review practice (regardless of due date)
    """
    user = get_or_create_user(db, username)
    
    # Get all learned words that are not mastered
    words = db.query(LearnedWord).filter(
        LearnedWord.user_id == user.id,
        LearnedWord.is_mastered == False
    ).all()
    
    return words

@router.post("/submit-attempt", response_model=AttemptResponse)
async def submit_attempt(
    attempt: AttemptCreate,
    username: str = "default",
    db: Session = Depends(get_db)
):
    """
    Submit an attempt for a word (quality 0-5)
    Updates spaced repetition algorithm using SM-2
    """
    user = get_or_create_user(db, username)
    
    # Get the word
    word = db.query(LearnedWord).filter(
        LearnedWord.id == attempt.word_id,
        LearnedWord.user_id == user.id
    ).first()
    
    if not word:
        raise HTTPException(status_code=404, detail="Word not found")
    
    # Validate quality
    if attempt.quality < 0 or attempt.quality > 5:
        raise HTTPException(status_code=400, detail="Quality must be between 0 and 5")
    
    # Update session tracking if this word is in today's session
    today = datetime.utcnow().date()
    session_entry = db.query(DailySessionWord).filter(
        DailySessionWord.user_id == user.id,
        DailySessionWord.word_id == word.id,
        DailySessionWord.session_date == today
    ).first()

    if session_entry:
        session_entry.times_reviewed_today = min(
            session_entry.goal_reviews_today,
            session_entry.times_reviewed_today + 1
        )
    
    # ALWAYS apply SM-2 algorithm consistently
    new_ef, new_interval, new_reps = calculate_next_review(
        attempt.quality,
        word.easiness_factor,
        word.interval,
        word.repetitions
    )
    
    word.easiness_factor = new_ef
    word.interval = new_interval
    word.repetitions = new_reps
    word.next_review = get_next_review_date(new_interval)
    word.last_reviewed = datetime.utcnow()
    
    # Update accuracy stats
    if attempt.quality >= 3:
        word.total_correct += 1
    else:
        word.total_incorrect += 1
    
    # Mark as mastered if interval is very long and EF is high
    if word.interval >= 30 and word.easiness_factor >= 2.5:
        word.is_mastered = True
    
    # Create attempt record
    new_attempt = Attempt(
        user_id=user.id,
        word_id=word.id,
        quality=attempt.quality,
        timestamp=datetime.utcnow()
    )
    db.add(new_attempt)
    
    # Update daily progress
    progress = get_or_create_daily_progress(db, user.id)
    progress.reviews_today += 1
    if attempt.quality >= 3:
        progress.correct_today += 1
    
    # Increment day_streak when user studies (if not already incremented today)
    if progress.reviews_today == 1 and progress.new_words_today == 0:
        # First activity of the day
        progress.day_streak += 1
    
    db.commit()
    db.refresh(new_attempt)
    
    return new_attempt

@router.get("/stats", response_model=StatsResponse)
async def get_stats(username: str = "default", db: Session = Depends(get_db)):
    """Get user learning statistics"""
    user = get_or_create_user(db, username)
    
    total_words = db.query(LearnedWord).filter(LearnedWord.user_id == user.id).count()
    mastered = db.query(LearnedWord).filter(
        LearnedWord.user_id == user.id,
        LearnedWord.is_mastered == True
    ).count()
    
    learning = total_words - mastered
    
    # Calculate accuracy
    all_words = db.query(LearnedWord).filter(LearnedWord.user_id == user.id).all()
    total_attempts = sum(w.total_correct + w.total_incorrect for w in all_words)
    total_correct = sum(w.total_correct for w in all_words)
    accuracy = (total_correct / total_attempts * 100) if total_attempts > 0 else 0
    
    # Calculate streak (simplified - consecutive days with progress)
    streak = 0
    current_date = datetime.utcnow().date()
    while True:
        day_progress = db.query(DailyProgress).filter(
            DailyProgress.user_id == user.id,
            DailyProgress.date >= datetime.combine(current_date, datetime.min.time()),
            DailyProgress.date < datetime.combine(current_date + timedelta(days=1), datetime.min.time())
        ).first()
        
        if day_progress and (day_progress.new_words_today > 0 or day_progress.reviews_today > 0):
            streak += 1
            current_date -= timedelta(days=1)
        else:
            break
        
        if streak > 365:  # Safety limit
            break
    
    return StatsResponse(
        total_words=total_words,
        mastered_words=mastered,
        learning_words=learning,
        accuracy=round(accuracy, 1),
        streak_days=streak
    )

@router.get("/progress", response_model=DailyProgressResponse)
async def get_progress(username: str = "default", db: Session = Depends(get_db)):
    """Get today's progress"""
    user = get_or_create_user(db, username)
    
    # Get today's date range (00:00:00 to 23:59:59)
    today = datetime.utcnow().date()
    start_of_day = datetime.combine(today, datetime.min.time())
    end_of_day = datetime.combine(today, datetime.max.time())
    
    # Query only TODAY's progress (not yesterday's)
    progress = db.query(DailyProgress).filter(
        DailyProgress.user_id == user.id,
        DailyProgress.date >= start_of_day,
        DailyProgress.date <= end_of_day
    ).first()
    
    if not progress:
        progress = DailyProgress(
            user_id=user.id,
            new_words_today=0,
            reviews_today=0,
            correct_today=0
        )
    
    # Count words due for review
    words_due = db.query(LearnedWord).filter(
        LearnedWord.user_id == user.id,
        LearnedWord.next_review <= datetime.utcnow(),
        LearnedWord.is_mastered == False
    ).count()
    
    return DailyProgressResponse(
        new_words_today=progress.new_words_today,
        reviews_today=progress.reviews_today,
        correct_today=progress.correct_today,
        day_streak=progress.day_streak or 0,
        words_due=words_due
    )

@router.post("/add-word", response_model=WordResponse)
async def add_word_manually(
    word_data: WordCreate,
    username: str = "default",
    db: Session = Depends(get_db)
):
    """Manually add a word to learning (respects user's daily limit setting)"""
    user = get_or_create_user(db, username)
    
    # Get user settings for daily limit
    user_settings = get_or_create_user_settings(db, user.id)
    daily_limit = user_settings.daily_new_words_limit
    
    # Check if word already exists
    existing = db.query(LearnedWord).filter(
        LearnedWord.user_id == user.id,
        LearnedWord.word_simplified == word_data.word_simplified
    ).first()
    
    if existing:
        return existing
    
    # Get or create today's progress
    today = datetime.utcnow().date()
    start_of_day = datetime.combine(today, datetime.min.time())
    end_of_day = datetime.combine(today, datetime.max.time())
    
    progress = db.query(DailyProgress).filter(
        DailyProgress.user_id == user.id,
        DailyProgress.date >= start_of_day,
        DailyProgress.date <= end_of_day
    ).first()
    
    if not progress:
        progress = DailyProgress(
            user_id=user.id,
            date=datetime.utcnow(),
            new_words_today=0,
            reviews_today=0,
            correct_today=0
        )
        db.add(progress)
    
    # Check if user has reached their configured daily limit
    if progress.new_words_today >= daily_limit:
        raise HTTPException(
            status_code=400, 
            detail=f"Daily limit reached. You can only add {daily_limit} new words per day. Come back tomorrow!"
        )
    
    # Create new learned word
    # Set next_review to now so it appears immediately in daily words
    new_word = LearnedWord(
        user_id=user.id,
        word_simplified=word_data.word_simplified,
        word_pinyin=word_data.word_pinyin,
        word_meaning=word_data.word_meaning,
        hsk_level=word_data.hsk_level,
        next_review=datetime.utcnow(),
        repetitions=0,  # Mark as new word
        interval=0,
        easiness_factor=2.5  # Default EF
    )
    db.add(new_word)
    db.flush()  # Flush to get the word ID
    
    # Add to today's session queue
    session_entry = DailySessionWord(
        user_id=user.id,
        word_id=new_word.id,
        session_date=today,
        goal_reviews_today=4,  # New words get 4 reviews
        times_reviewed_today=0,
        is_new=True
    )
    db.add(session_entry)
    
    # Update daily progress
    progress.new_words_today += 1
    
    db.commit()
    db.refresh(new_word)
    
    return new_word

@router.get("/suggest-next-words")
async def suggest_next_words(username: str = "default", limit: int = 5, db: Session = Depends(get_db)):
    """
    Suggest next words to learn based on HSK level progression
    Returns words from the lowest HSK level that haven't been learned yet
    """
    user = get_or_create_user(db, username)
    
    # Get all learned word IDs
    learned_words = db.query(LearnedWord.word_simplified).filter(
        LearnedWord.user_id == user.id
    ).all()
    learned_simplified = {w.word_simplified for w in learned_words}
    
    # Load HSK data
    hsk_data = load_hsk_data()
    
    # Filter to only HSK 1-6 levels and sort by level
    hsk_levels_order = ["new-1", "new-2", "new-3", "new-4", "new-5", "new-6"]
    
    suggestions = []
    for level in hsk_levels_order:
        if len(suggestions) >= limit:
            break
        
        # Find words from this level that haven't been learned
        for word in hsk_data:
            if len(suggestions) >= limit:
                break
            
            # Skip if no level or no forms
            if not word.get('level') or not isinstance(word.get('level'), list):
                continue
            if not word.get('forms') or len(word['forms']) == 0:
                continue
            
            # Check if word is in this level (exact match)
            if level not in word['level']:
                continue
                
            simplified = word.get('simplified', '')
            
            # Skip if already learned or no simplified form
            if not simplified or simplified in learned_simplified:
                continue
            
            # Get pinyin and meaning from ALL forms
            all_meanings = []
            pinyins = []
            
            for form in word['forms']:
                # Collect pinyin from each form
                if 'transcriptions' in form and form['transcriptions']:
                    form_pinyin = form['transcriptions'].get('pinyin', '')
                    if form_pinyin and form_pinyin not in pinyins:
                        pinyins.append(form_pinyin)
                
                # Collect meanings from each form
                if 'meanings' in form and isinstance(form['meanings'], list):
                    for m in form['meanings']:
                        if m not in all_meanings:
                            all_meanings.append(m)
            
            # Use all collected pinyins (comma separated if multiple)
            pinyin = ', '.join(pinyins) if pinyins else ''
            
            # Use all collected meanings (max 5 to keep it reasonable)
            meaning = '; '.join(all_meanings[:5]) if all_meanings else 'No definition'
            
            suggestions.append({
                'simplified': simplified,
                'pinyin': pinyin,
                'meaning': meaning,
                'hsk_level': level
            })
    
    return suggestions

@router.get("/hsk-level-words")
async def get_hsk_level_words(level: str, username: str = "default", db: Session = Depends(get_db)):
    """
    Get all words from a specific HSK level for review practice
    Example: level='new-2' or 'old-2' returns all HSK 2 words
    """
    user = get_or_create_user(db, username)
    
    # Get learned words for this user
    learned_words = db.query(LearnedWord.word_simplified).filter(
        LearnedWord.user_id == user.id
    ).all()
    learned_simplified = {w.word_simplified for w in learned_words}
    
    # Load HSK data
    hsk_data = load_hsk_data()
    
    # Filter words by HSK level - must match EXACTLY the level (not just contain it)
    level_words = []
    for word in hsk_data:
        # Skip if no level or no forms
        if not word.get('level') or not isinstance(word.get('level'), list):
            continue
        if not word.get('forms') or len(word['forms']) == 0:
            continue
        
        # Check if this exact level is in the word's levels
        if level not in word['level']:
            continue
            
        simplified = word.get('simplified', '')
        if not simplified:
            continue
        
        # Get pinyin and meaning from ALL forms
        all_meanings = []
        pinyins = []
        
        for form in word['forms']:
            # Collect pinyin from each form
            if 'transcriptions' in form and form['transcriptions']:
                form_pinyin = form['transcriptions'].get('pinyin', '')
                if form_pinyin and form_pinyin not in pinyins:
                    pinyins.append(form_pinyin)
            
            # Collect meanings from each form
            if 'meanings' in form and isinstance(form['meanings'], list):
                for m in form['meanings']:
                    if m not in all_meanings:
                        all_meanings.append(m)
        
        pinyin = ', '.join(pinyins) if pinyins else ''
        meaning = '; '.join(all_meanings[:5]) if all_meanings else 'No definition'
        
        level_words.append({
            'simplified': simplified,
            'pinyin': pinyin,
            'meaning': meaning,
            'hsk_level': level,
            'is_learned': simplified in learned_simplified
        })
    
    return level_words

@router.delete("/reset")
async def reset_progress(username: str = "default", db: Session = Depends(get_db)):
    """Reset all progress for a user (for testing)"""
    user = get_or_create_user(db, username)
    
    db.query(Attempt).filter(Attempt.user_id == user.id).delete()
    db.query(LearnedWord).filter(LearnedWord.user_id == user.id).delete()
    db.query(DailyProgress).filter(DailyProgress.user_id == user.id).delete()
    
    db.commit()
    
    return {"message": "Progress reset successfully"}

def get_or_create_user_settings(db: Session, user_id: int) -> UserSettings:
    """Get or create user settings with defaults"""
    settings = db.query(UserSettings).filter(UserSettings.user_id == user_id).first()
    if not settings:
        settings = UserSettings(
            user_id=user_id,
            daily_new_words_limit=5  # Default value
        )
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings

@router.get("/settings", response_model=UserSettingsResponse)
async def get_user_settings(username: str = "default", db: Session = Depends(get_db)):
    """Get user's learning settings"""
    user = get_or_create_user(db, username)
    settings = get_or_create_user_settings(db, user.id)
    return settings

@router.put("/settings", response_model=UserSettingsResponse)
async def update_user_settings(
    settings_update: UserSettingsUpdate,
    username: str = "default",
    db: Session = Depends(get_db)
):
    """Update user's learning settings"""
    user = get_or_create_user(db, username)
    settings = get_or_create_user_settings(db, user.id)
    
    # Validate daily_new_words_limit (between 1 and 100)
    if settings_update.daily_new_words_limit < 1 or settings_update.daily_new_words_limit > 100:
        raise HTTPException(
            status_code=400,
            detail="Daily new words limit must be between 1 and 100"
        )
    
    settings.daily_new_words_limit = settings_update.daily_new_words_limit
    settings.updated_at = datetime.utcnow()
    
    db.commit()
    db.refresh(settings)
    
    return settings
