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
class PackageResponse(BaseModel):
    id: int
    name: str
    hsk_level: str
    description: str
    total_words: int
    daily_goal: int
    
    class Config:
        from_attributes = True

class UserPackageResponse(BaseModel):
    id: int
    package_id: int
    package_name: str
    hsk_level: str
    is_active: bool
    started_at: datetime
    completed_at: Optional[datetime]
    words_learned: int
    words_mastered: int
    total_words: int
    progress_percentage: float
    
class ActivatePackageRequest(BaseModel):
    package_id: int

class PackageDailyWordsResponse(BaseModel):
    package_id: int
    package_name: str
    words: List[dict]
    new_words_today: int
    reviews_today: int
    daily_goal: int

class MarkKnownRequest(BaseModel):
    word_simplified: str
    word_pinyin: str
    word_meaning: str
    hsk_level: str
    word_index: Optional[int] = None

class SubmitReviewRequest(BaseModel):
    word_id: int
    quality: int  # 0-5

# Load HSK data
def load_hsk_data():
    hsk_path = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'data', 'hsk.json')
    with open(hsk_path, 'r', encoding='utf-8') as f:
        return json.load(f)

def update_package_progress(db: Session, user_package: UserPackage):
    """Update words_learned and words_mastered counts for a package"""
    # Count total learned words (vistas)
    total_learned = db.query(LearnedWord).filter(
        LearnedWord.user_id == user_package.user_id,
        LearnedWord.package_id == user_package.package_id
    ).count()
    
    # Count mastered words (dominadas): easiness >= 2.5, interval >= 7 days, repetitions >= 3
    mastered = db.query(LearnedWord).filter(
        LearnedWord.user_id == user_package.user_id,
        LearnedWord.package_id == user_package.package_id,
        LearnedWord.easiness_factor >= 2.5,
        LearnedWord.interval >= 7,
        LearnedWord.repetitions >= 3
    ).count()
    
    user_package.words_learned = total_learned
    user_package.words_mastered = mastered
    db.commit()


def remove_word_from_session(db: Session, user_package_id: int, word_index: Optional[int]):
    """Remove a word index from today's cached session so it is not prompted again."""
    if word_index is None:
        return

    today = datetime.utcnow().date()
    session = db.query(SessionWord).filter(
        SessionWord.user_package_id == user_package_id,
        SessionWord.date >= datetime.combine(today, datetime.min.time()),
        SessionWord.is_active == True
    ).first()

    if not session or not session.word_indices:
        return

    try:
        indices = json.loads(session.word_indices)
    except Exception:
        indices = []

    if word_index not in indices:
        return

    indices = [idx for idx in indices if idx != word_index]
    session.word_indices = json.dumps(indices)
    if not indices:
        session.is_active = False

# Initialize packages in database
def init_packages(db: Session):
    """Create default HSK packages if they don't exist"""
    hsk_data = load_hsk_data()
    
    for level in ['old-1', 'old-2', 'old-3', 'old-4', 'old-5', 'old-6']:
        existing = db.query(Package).filter(Package.hsk_level == level).first()
        if not existing:
            # Count words for this level
            word_count = sum(1 for word in hsk_data if level in word.get('level', []))
            
            package = Package(
                name=f"HSK {level.replace('old-', '')}",
                hsk_level=level,
                description=f"Aprende las {word_count} palabras del HSK {level.replace('old-', '')}",
                total_words=word_count,
                daily_goal=5
            )
            db.add(package)
    
    db.commit()

@router.get("/packages", response_model=List[PackageResponse])
def get_available_packages(db: Session = Depends(get_db)):
    """Get all available HSK packages"""
    # Initialize packages if needed
    init_packages(db)
    
    packages = db.query(Package).order_by(Package.hsk_level).all()
    return packages

@router.get("/user-packages/{username}", response_model=List[UserPackageResponse])
def get_user_packages(username: str, db: Session = Depends(get_db)):
    """Get user's active packages"""
    user = db.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user_packages = db.query(UserPackage).filter(
        UserPackage.user_id == user.id
    ).all()
    
    result = []
    for up in user_packages:
        # Update progress counts
        update_package_progress(db, up)
        
        package = db.query(Package).filter(Package.id == up.package_id).first()
        result.append(UserPackageResponse(
            id=up.id,
            package_id=package.id,
            package_name=package.name,
            hsk_level=package.hsk_level,
            is_active=up.is_active,
            started_at=up.started_at,
            completed_at=up.completed_at,
            words_learned=up.words_learned,
            words_mastered=up.words_mastered,
            total_words=package.total_words,
            progress_percentage=round((up.words_learned / package.total_words * 100) if package.total_words > 0 else 0, 1)
        ))
    
    return result

@router.post("/user-packages/{username}/activate")
def activate_package(username: str, request: ActivatePackageRequest, db: Session = Depends(get_db)):
    """Activate a package for the user"""
    user = db.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    package = db.query(Package).filter(Package.id == request.package_id).first()
    if not package:
        raise HTTPException(status_code=404, detail="Package not found")
    
    # Check if already activated
    existing = db.query(UserPackage).filter(
        UserPackage.user_id == user.id,
        UserPackage.package_id == package.id
    ).first()
    
    if existing:
        existing.is_active = True
        db.commit()
        return {"message": "Package reactivated", "user_package_id": existing.id}
    
    # Create new user package
    user_package = UserPackage(
        user_id=user.id,
        package_id=package.id,
        is_active=True,
        current_position=0
    )
    db.add(user_package)
    db.commit()
    
    return {"message": "Package activated", "user_package_id": user_package.id}

@router.post("/user-packages/{username}/deactivate/{package_id}")
def deactivate_package(username: str, package_id: int, db: Session = Depends(get_db)):
    """Deactivate a package"""
    user = db.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user_package = db.query(UserPackage).filter(
        UserPackage.user_id == user.id,
        UserPackage.package_id == package_id
    ).first()
    
    if not user_package:
        raise HTTPException(status_code=404, detail="User package not found")
    
    user_package.is_active = False
    db.commit()
    
    return {"message": "Package deactivated"}

@router.get("/packages/{package_id}/daily-words/{username}")
def get_package_daily_words(package_id: int, username: str, db: Session = Depends(get_db)):
    """Get today's 5 words for a specific package + scheduled reviews"""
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
    
    # Get or create today's progress
    today = datetime.utcnow().date()
    daily_progress = db.query(PackageDailyProgress).filter(
        PackageDailyProgress.user_package_id == user_package.id,
        PackageDailyProgress.date >= datetime.combine(today, datetime.min.time())
    ).first()
    
    if not daily_progress:
        daily_progress = PackageDailyProgress(
            user_package_id=user_package.id,
            new_words_today=0,
            reviews_today=0
        )
        db.add(daily_progress)
        db.commit()
    
    # Get HSK data
    hsk_data = load_hsk_data()
    package_words = [w for w in hsk_data if package.hsk_level in w.get('level', [])]
    
    print(f"DEBUG: Package {package.name} ({package.hsk_level})")
    print(f"DEBUG: Total words in HSK data: {len(hsk_data)}")
    print(f"DEBUG: Words for this package: {len(package_words)}")
    print(f"DEBUG: Current position: {user_package.current_position}")
    print(f"DEBUG: New words today: {daily_progress.new_words_today}/{package.daily_goal}")
    
    result_words = []
    
    # 1. Add new words for today (up to 5) - randomized
    if daily_progress.new_words_today < package.daily_goal:
        words_to_add = package.daily_goal - daily_progress.new_words_today
        
        # Get words that haven't been learned yet
        learned_word_indices = set()
        learned_words = db.query(LearnedWord).filter(
            LearnedWord.user_id == user.id,
            LearnedWord.package_id == package_id
        ).all()
        
        # Track which indices have been learned by matching simplified characters
        for lw in learned_words:
            for idx, word in enumerate(package_words):
                if word.get('simplified') == lw.word_simplified:
                    learned_word_indices.add(idx)
                    break
        
        # Get available unlearned words
        available_indices = [i for i in range(len(package_words)) if i not in learned_word_indices]
        
        # Randomly select words from available ones
        if available_indices:
            selected_indices = random.sample(available_indices, min(words_to_add, len(available_indices)))
            
            for i in selected_indices:
                word = package_words[i]
                if word.get('forms') and len(word['forms']) > 0:
                    form = word['forms'][0]
                    transcriptions = form.get('transcriptions', {})
                    meanings = form.get('meanings', [])
                    
                    pinyin = transcriptions.get('pinyin', '') if isinstance(transcriptions, dict) else ''
                    meaning = meanings[0] if meanings and len(meanings) > 0 else ''
                    
                    result_words.append({
                        'simplified': word.get('simplified', ''),
                        'pinyin': pinyin,
                        'meaning': meaning,
                        'hsk_level': package.hsk_level,
                        'is_new': True,
                        'word_index': i
                    })
    
    # 2. Add scheduled reviews for this package
    today_reviews = db.query(LearnedWord).filter(
        LearnedWord.user_id == user.id,
        LearnedWord.package_id == package_id,
        LearnedWord.next_review <= datetime.utcnow()
    ).all()
    
    for word in today_reviews:
        result_words.append({
            'id': word.id,
            'simplified': word.word_simplified,
            'pinyin': word.word_pinyin,
            'meaning': word.word_meaning,
            'hsk_level': word.hsk_level,
            'is_new': False,
            'easiness_factor': word.easiness_factor,
            'interval': word.interval,
            'repetitions': word.repetitions
        })
    
    # 3. Randomize order of all words (new + reviews)
    random.shuffle(result_words)
    
    return PackageDailyWordsResponse(
        package_id=package.id,
        package_name=package.name,
        words=result_words,
        new_words_today=daily_progress.new_words_today,
        reviews_today=daily_progress.reviews_today,
        daily_goal=package.daily_goal
    )

@router.post("/packages/{package_id}/learn-word/{username}")
def learn_word_from_package(
    package_id: int,
    username: str,
    word_index: int,
    db: Session = Depends(get_db)
):
    """Mark a word as learned from a package"""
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
    
    # Get word from HSK data
    hsk_data = load_hsk_data()
    package_words = [w for w in hsk_data if package.hsk_level in w.get('level', [])]
    
    if word_index >= len(package_words):
        raise HTTPException(status_code=404, detail="Word not found")
    
    word = package_words[word_index]
    form = word['forms'][0] if word.get('forms') else None
    if not form:
        raise HTTPException(status_code=400, detail="Invalid word data")
    
    simplified = word.get('simplified', '')
    transcriptions = form.get('transcriptions', {})
    if isinstance(transcriptions, dict):
        pinyin = transcriptions.get('pinyin', '')
    elif isinstance(transcriptions, list):
        pinyin = transcriptions[0] if transcriptions else ''
    else:
        pinyin = ''
    meaning = form.get('meanings', [''])[0]
    
    # Check if already learned
    existing = db.query(LearnedWord).filter(
        LearnedWord.user_id == user.id,
        LearnedWord.word_simplified == simplified,
        LearnedWord.package_id == package_id
    ).first()
    
    if existing:
        return {"message": "Word already learned", "word_id": existing.id}
    
    # Get or create today's progress
    today = datetime.utcnow().date()
    daily_progress = db.query(PackageDailyProgress).filter(
        PackageDailyProgress.user_package_id == user_package.id,
        PackageDailyProgress.date >= datetime.combine(today, datetime.min.time())
    ).first()
    
    if not daily_progress:
        daily_progress = PackageDailyProgress(
            user_package_id=user_package.id,
            new_words_today=0,
            reviews_today=0
        )
        db.add(daily_progress)
    
    # Check daily limit
    if daily_progress.new_words_today >= package.daily_goal:
        raise HTTPException(
            status_code=400,
            detail=f"Daily limit reached for this package ({package.daily_goal} words/day)"
        )
    
    # Create learned word
    new_word = LearnedWord(
        user_id=user.id,
        package_id=package_id,
        word_simplified=simplified,
        word_pinyin=pinyin,
        word_meaning=meaning,
        hsk_level=package.hsk_level,
        next_review=datetime.utcnow(),
        repetitions=0,
        interval=0,
        easiness_factor=2.5
    )
    db.add(new_word)
    
    # Update progress
    daily_progress.new_words_today += 1
    user_package.words_learned += 1
    user_package.current_position = max(user_package.current_position, word_index + 1)

    remove_word_from_session(db, user_package.id, word_index)
    
    db.commit()
    db.refresh(new_word)
    
    return {
        "message": "Word added successfully",
        "word_id": new_word.id,
        "progress": {
            "new_words_today": daily_progress.new_words_today,
            "daily_goal": package.daily_goal
        }
    }
@router.get("/packages/{package_id}/daily-session/{username}")
def get_daily_session(package_id: int, username: str, db: Session = Depends(get_db)):
    """
    Get today's learning session with:
    - 5 new words (each appearing 3x)
    - Up to 10 review words (previously learned)
    - Session is consistent throughout the day
    """
    print(f"DEBUG: Requesting daily session for '{username}' (repr: {repr(username)}) package {package_id}")
    try:
        user = db.query(User).filter(User.username == username).first()
        if not user:
            print("DEBUG: User not found")
            raise HTTPException(status_code=404, detail="User not found")
        
        print(f"DEBUG: User found: {user.id}")
        
        package = db.query(Package).filter(Package.id == package_id).first()
        if not package:
            print("DEBUG: Package not found")
            raise HTTPException(status_code=404, detail="Package not found")
            
        print(f"DEBUG: Package found: {package.name}")
        
        user_package = db.query(UserPackage).filter(
            UserPackage.user_id == user.id,
            UserPackage.package_id == package_id,
            UserPackage.is_active == True
        ).first()
        
        if not user_package:
            print("DEBUG: User package not active")
            raise HTTPException(status_code=404, detail="Package not activated")
            
        print(f"DEBUG: User package found: {user_package.id}")
        
        # Daily progress + session tracking
        today = datetime.utcnow().date()
        print(f"DEBUG: Checking session for date {today}")

        daily_progress = db.query(PackageDailyProgress).filter(
            PackageDailyProgress.user_package_id == user_package.id,
            PackageDailyProgress.date >= datetime.combine(today, datetime.min.time())
        ).first()

        if not daily_progress:
            daily_progress = PackageDailyProgress(
                user_package_id=user_package.id,
                new_words_today=0,
                reviews_today=0
            )
            db.add(daily_progress)
            db.commit()

        session = db.query(SessionWord).filter(
            SessionWord.user_package_id == user_package.id,
            SessionWord.date >= datetime.combine(today, datetime.min.time()),
            SessionWord.is_active == True
        ).first()

        print(f"DEBUG: Session found: {session is not None}")
    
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
        
        if daily_progress.new_words_today >= package.daily_goal:
            print("DEBUG: Daily new-word limit reached; disabling session")
            if session:
                session.is_active = False
                session.word_indices = json.dumps([])
                db.commit()
        else:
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
                try:
                    new_word_indices = json.loads(session.word_indices or '[]')
                except Exception:
                    new_word_indices = []
        
        result_words = []
        
        # Add the 5 new words (each 3 times)
        for idx in new_word_indices:
            if idx < len(package_words):
                word = package_words[idx]
                if word.get('forms') and len(word['forms']) > 0:
                    form = word['forms'][0]
                    transcriptions = form.get('transcriptions', {})
                    pinyin = transcriptions.get('pinyin', '') if isinstance(transcriptions, dict) else ''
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
    except HTTPException:
        raise
    except Exception as e:
        print(f"ERROR in get_daily_session: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")


@router.post("/packages/{package_id}/mark-known/{username}")
def mark_word_as_known(
    package_id: int,
    username: str,
    request: MarkKnownRequest,
    db: Session = Depends(get_db)
):
    """Mark a word as already known and skip it for today's session."""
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

    today = datetime.utcnow().date()
    daily_progress = db.query(PackageDailyProgress).filter(
        PackageDailyProgress.user_package_id == user_package.id,
        PackageDailyProgress.date >= datetime.combine(today, datetime.min.time())
    ).first()

    if not daily_progress:
        daily_progress = PackageDailyProgress(
            user_package_id=user_package.id,
            new_words_today=0,
            reviews_today=0
        )
        db.add(daily_progress)

    if daily_progress.new_words_today >= package.daily_goal:
        raise HTTPException(
            status_code=400,
            detail=f"Daily limit reached for this package ({package.daily_goal} words/day)"
        )
    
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

    daily_progress.new_words_today += 1
    user_package.words_learned += 1
    if request.word_index is not None:
        user_package.current_position = max(user_package.current_position, request.word_index + 1)

    remove_word_from_session(db, user_package.id, request.word_index)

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

