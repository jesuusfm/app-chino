from sqlalchemy import Column, Integer, String, Float, DateTime, Date, ForeignKey, Boolean, Enum
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base
import enum

class UserRole(enum.Enum):
    FREE = "free"
    PREMIUM = "premium"
    ADMIN = "admin"

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    role = Column(String, default="free")  # free, premium, admin
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    subscription_expires = Column(DateTime, nullable=True)  # For premium users
    
    learned_words = relationship("LearnedWord", back_populates="user")
    attempts = relationship("Attempt", back_populates="user")
    daily_sessions = relationship("DailySessionWord", back_populates="user")
    collections = relationship("VocabCollection", back_populates="user")

class VocabCollection(Base):
    __tablename__ = "vocab_collections"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    name = Column(String, index=True)
    description = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User", back_populates="collections")
    words = relationship("CollectionWord", back_populates="collection", cascade="all, delete-orphan")

class CollectionWord(Base):
    __tablename__ = "collection_words"
    
    id = Column(Integer, primary_key=True, index=True)
    collection_id = Column(Integer, ForeignKey("vocab_collections.id"))
    word_simplified = Column(String)
    word_pinyin = Column(String)
    word_meaning = Column(String)
    hsk_level = Column(String, nullable=True)
    added_at = Column(DateTime, default=datetime.utcnow)
    
    collection = relationship("VocabCollection", back_populates="words")

class LearnedWord(Base):
    __tablename__ = "learned_words"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    package_id = Column(Integer, ForeignKey("packages.id"), nullable=True)  # Link to package
    word_simplified = Column(String, index=True)
    word_pinyin = Column(String)
    word_meaning = Column(String)
    hsk_level = Column(String)
    
    # Spaced repetition fields (SM-2 algorithm)
    easiness_factor = Column(Float, default=2.5)  # Difficulty (2.5 is default)
    interval = Column(Integer, default=1)  # Days until next review
    repetitions = Column(Integer, default=0)  # Number of correct repetitions
    next_review = Column(DateTime, default=datetime.utcnow)
    
    created_at = Column(DateTime, default=datetime.utcnow)  # When word was added
    first_learned = Column(DateTime, default=datetime.utcnow)
    last_reviewed = Column(DateTime, default=datetime.utcnow)
    
    total_correct = Column(Integer, default=0)
    total_incorrect = Column(Integer, default=0)
    
    is_mastered = Column(Boolean, default=False)
    
    # New fields for improved flashcard system
    word_status = Column(String, default="learning")  # known, learning, mastered
    times_seen = Column(Integer, default=0)  # How many times shown
    times_failed = Column(Integer, default=0)  # How many times rated 0-2
    session_count_today = Column(Integer, default=0)  # Times shown in today's session
    last_session_date = Column(DateTime, nullable=True)  # Reset session count daily
    
    user = relationship("User", back_populates="learned_words")
    attempts = relationship("Attempt", back_populates="word")
    session_entries = relationship("DailySessionWord", back_populates="word")

class Attempt(Base):
    __tablename__ = "attempts"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    word_id = Column(Integer, ForeignKey("learned_words.id"))
    
    quality = Column(Integer)  # 0-5 scale (SM-2 algorithm)
    # 0: complete blackout
    # 1: incorrect, correct answer remembered
    # 2: incorrect, correct answer seemed easy to recall
    # 3: correct, but difficult to recall
    # 4: correct, hesitation
    # 5: perfect recall
    
    timestamp = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User", back_populates="attempts")
    word = relationship("LearnedWord", back_populates="attempts")

class Package(Base):
    __tablename__ = "packages"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True)  # "HSK 1", "HSK 2", etc.
    hsk_level = Column(String)  # "old-1", "old-2", etc.
    description = Column(String)
    total_words = Column(Integer)
    daily_goal = Column(Integer, default=5)  # Words per day
    created_at = Column(DateTime, default=datetime.utcnow)
    
    user_packages = relationship("UserPackage", back_populates="package")

class UserPackage(Base):
    __tablename__ = "user_packages"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    package_id = Column(Integer, ForeignKey("packages.id"))
    
    is_active = Column(Boolean, default=True)
    started_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    
    # Progress tracking
    words_learned = Column(Integer, default=0)
    words_mastered = Column(Integer, default=0)
    current_position = Column(Integer, default=0)  # Next word index to learn
    
    package = relationship("Package", back_populates="user_packages")
    daily_progress = relationship("PackageDailyProgress", back_populates="user_package")

class PackageDailyProgress(Base):
    __tablename__ = "package_daily_progress"
    
    id = Column(Integer, primary_key=True, index=True)
    user_package_id = Column(Integer, ForeignKey("user_packages.id"))
    date = Column(DateTime, default=datetime.utcnow)
    
    new_words_today = Column(Integer, default=0)
    reviews_today = Column(Integer, default=0)
    correct_today = Column(Integer, default=0)
    
    user_package = relationship("UserPackage", back_populates="daily_progress")

class DailyProgress(Base):
    __tablename__ = "daily_progress"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    date = Column(DateTime, default=datetime.utcnow)
    new_words_today = Column(Integer, default=0)
    reviews_today = Column(Integer, default=0)
    correct_today = Column(Integer, default=0)
    day_streak = Column(Integer, default=0)  # Consecutive days of activity

class SessionWord(Base):
    """Stores the daily word selection for session consistency"""
    __tablename__ = "session_words"
    
    id = Column(Integer, primary_key=True, index=True)
    user_package_id = Column(Integer, ForeignKey("user_packages.id"))
    date = Column(DateTime, default=datetime.utcnow)
    word_indices = Column(String)  # JSON array of word indices [0,5,12,33,45]
    is_active = Column(Boolean, default=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)

class DailySessionWord(Base):
    __tablename__ = "daily_session_words"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    word_id = Column(Integer, ForeignKey("learned_words.id"))
    session_date = Column(Date, index=True)
    goal_reviews_today = Column(Integer, default=0)
    times_reviewed_today = Column(Integer, default=0)
    is_new = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="daily_sessions")
    word = relationship("LearnedWord", back_populates="session_entries")

class UserSettings(Base):
    """User-specific settings for learning parameters"""
    __tablename__ = "user_settings"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True)
    
    # Flashcard settings
    daily_new_words_limit = Column(Integer, default=5)  # Max new words per day
    
    # Future settings can be added here:
    # pomodoro_duration = Column(Integer, default=25)  # Minutes
    # break_duration = Column(Integer, default=5)  # Minutes
    # auto_play_audio = Column(Boolean, default=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
