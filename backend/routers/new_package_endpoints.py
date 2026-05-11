from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Package, UserPackage, PackageDailyProgress, LearnedWord, User, SessionWord
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime, timedelta
from spaced_repetition import calculate_next_review
import json
import os
import random

router = APIRouter()

# Pydantic models
class MarkKnownRequest(BaseModel):
    word_simplified: str
    word_pinyin: str
    word_meaning: str
    hsk_level: str

class SubmitReviewRequest(BaseModel):
    word_id: int
    quality: int  # 0-5

# ... [rest of the existing code would go here]

@router.get("/packages/{package_id}/daily-session/{username}")
def get_daily_session(package_id: int, username: str, db: Session = Depends(get_db)):
    """
    Get today's learning session with:
    - 5 new words (each appearing 3x)
    - Up to 10 review words (previously learned)
    - Session is consistent throughout the day
    """
    user = db.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    package = db.query(Package).filter(Package.id == package_id).first()
    if not package:
        raise HTTPException(status_code=404, detail="Package not found")
    
    user_package = db.query(UserPackage).filter(
        UserPackage.user_id == user.id,
        UserPackage.package_id == package_id,
        UserPackage.is_active == True
    ).first()
    
    if not user_package:
        raise HTTPException(status_code=404, detail="Package not activated")
    
    # Get or create today's session
    today = datetime.utcnow().date()
    session = db.query(SessionWord).filter(
        SessionWord.user_package_id == user_package.id,
        SessionWord.date >= datetime.combine(today, datetime.min.time()),
        SessionWord.is_active == True
    ).first()
    
    # Load HSK data
    hsk_path = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'data', 'hsk.json')
    with open(hsk_path, 'r', encoding='utf-8') as f:
        hsk_data = json.load(f)
    
    package_words = [w for w in hsk_data if package.hsk_level in w.get('level', [])]
    
    # Get already learned words
    learned_words = db.query(LearnedWord).filter(
        LearnedWord.user_id == user.id,
        LearnedWord.package_id == package_id
    ).all()
    
    learned_indices = set()
    for lw in learned_words:
        for idx, word in enumerate(package_words):
            if word.get('simplified') == lw.word_simplified:
                learned_indices.add(idx)
                break
    
    new_word_indices = []
    
    if not session:
        # Create new session - select 5 new words
        available_indices = [i for i in range(len(package_words)) if i not in learned_indices]
        
        # Select 5 random words or whatever is available
        num_new_words = min(5, len(available_indices))
        new_word_indices = random.sample(available_indices, num_new_words) if available_indices else []
        
        # Store session
        session = SessionWord(
            user_package_id=user_package.id,
            word_indices=json.dumps(new_word_indices),
            is_active=True
        )
        db.add(session)
        db.commit()
    else:
        # Use existing session's words
        new_word_indices = json.loads(session.word_indices)
    
    result_words = []
    
    # Add the 5 new words (each 3 times)
    for idx in new_word_indices:
        if idx < len(package_words):
            word = package_words[idx]
            if word.get('forms') and len(word['forms']) > 0:
                form = word['forms'][0]
                pinyin = form.get('transcriptions', [''])[0] if form.get('transcriptions') else ''
                meaning = form.get('meanings', [''])[0] if form.get('meanings') else ''
                
                word_data = {
                    'simplified': word.get('simplified', ''),
                    'pinyin': pinyin,
                    'meaning': meaning,
                    'hsk_level': package.hsk_level,
                    'is_new': True,
                    'word_index': idx,
                    'id': None  # Not learned yet
                }
                
                # Add 3 times for spaced repetition within session
                for _ in range(3):
                    result_words.append(word_data.copy())
    
    # Add up to 10 review words (previously learned)
    review_words = [lw for lw in learned_words if lw.next_review <= datetime.utcnow()]
    review_limit = min(10, len(review_words))
    selected_reviews = random.sample(review_words, review_limit) if review_words else []
    
    for lw in selected_reviews:
        # Reset session count if it's a new day
        if lw.last_session_date is None or lw.last_session_date.date() < today:
            lw.session_count_today = 0
            lw.last_session_date = datetime.utcnow()
        
        result_words.append({
            'id': lw.id,
            'simplified': lw.word_simplified,
            'pinyin': lw.word_pinyin,
            'meaning': lw.word_meaning,
            'hsk_level': lw.hsk_level,
            'is_new': False,
            'easiness_factor': lw.easiness_factor,
            'interval': lw.interval,
            'repetitions': lw.repetitions,
            'times_seen': lw.times_seen,
            'times_failed': lw.times_failed,
            'word_status': lw.word_status
        })
    
    # Shuffle to space out duplicates
    random.shuffle(result_words)
    
    db.commit()
    
    return {
        "package_id": package.id,
        "package_name": package.name,
        "words": result_words,
        "new_words_count": len(new_word_indices),
        "review_words_count": len(selected_reviews),
        "total_session_words": len(result_words)
    }


@router.post("/packages/{package_id}/mark-known/{username}")
def mark_word_as_known(
    package_id: int,
    username: str,
    request: MarkKnownRequest,
    db: Session = Depends(get_db)
):
    """Mark a word as already known (doesn't count toward daily limit)"""
    user = db.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    package = db.query(Package).filter(Package.id == package_id).first()
    if not package:
        raise HTTPException(status_code=404, detail="Package not found")
    
    # Check if already learned
    existing = db.query(LearnedWord).filter(
        LearnedWord.user_id == user.id,
        LearnedWord.word_simplified == request.word_simplified,
        LearnedWord.package_id == package_id
    ).first()
    
    if existing:
        return {"message": "Word already in learned list", "word_id": existing.id}
    
    # Create learned word with "known" status
    known_word = LearnedWord(
        user_id=user.id,
        package_id=package_id,
        word_simplified=request.word_simplified,
        word_pinyin=request.word_pinyin,
        word_meaning=request.word_meaning,
        hsk_level=request.hsk_level,
        word_status="known",  # Mark as known
        next_review=datetime.utcnow() + timedelta(days=7),  # Review in 7 days
        repetitions=5,  # High initial repetitions
        interval=7,
        easiness_factor=2.5,
        times_seen=1
    )
    db.add(known_word)
    db.commit()
    db.refresh(known_word)
    
    return {
        "message": "Word marked as known",
        "word_id": known_word.id,
        "word_status": "known"
    }


@router.post("/packages/{package_id}/submit-review/{username}")
def submit_word_review(
    package_id: int,
    username: str,
    request: SubmitReviewRequest,
    db: Session = Depends(get_db)
):
    """
    Submit a review attempt for a word
    Tracks: times_seen, times_failed, session_count, quality ratings
    """
    user = db.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    word = db.query(LearnedWord).filter(
        LearnedWord.id == request.word_id,
        LearnedWord.user_id == user.id
    ).first()
    
    if not word:
        raise HTTPException(status_code=404, detail="Word not found")
    
    # Update statistics
    word.times_seen += 1
    if request.quality <= 2:  # Failed (0-2)
        word.times_failed += 1
    
    # Update session count
    today = datetime.utcnow().date()
    if word.last_session_date is None or word.last_session_date.date() < today:
        word.session_count_today = 1
        word.last_session_date = datetime.utcnow()
    else:
        word.session_count_today += 1
    
    # Calculate next review using SM-2 algorithm
    next_review_date, new_ef, new_interval, new_reps = calculate_next_review(
        word.easiness_factor,
        word.interval,
        word.repetitions,
        request.quality
    )
    
    word.easiness_factor = new_ef
    word.interval = new_interval
    word.repetitions = new_reps
    word.next_review = next_review_date
    word.last_reviewed = datetime.utcnow()
    
    # Update correct/incorrect counters
    if request.quality >= 3:
        word.total_correct += 1
    else:
        word.total_incorrect += 1
    
    # Update status based on performance
    if word.repetitions >= 5 and word.easiness_factor >= 2.5:
        word.word_status = "mastered"
        word.is_mastered = True
    elif word.word_status == "known":
        pass  # Keep as known
    else:
        word.word_status = "learning"
    
    db.commit()
    db.refresh(word)
    
    return {
        "message": "Review submitted",
        "word_status": word.word_status,
        "next_review": word.next_review,
        "times_seen": word.times_seen,
        "times_failed": word.times_failed,
        "session_count_today": word.session_count_today
    }
