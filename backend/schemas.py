from pydantic import BaseModel
from datetime import datetime, date
from typing import Optional, List

class WordBase(BaseModel):
    word_simplified: str
    word_pinyin: str
    word_meaning: str
    hsk_level: str

class WordCreate(WordBase):
    pass

class WordResponse(WordBase):
    id: int
    easiness_factor: float
    interval: int
    repetitions: int
    next_review: datetime
    total_correct: int
    total_incorrect: int
    is_mastered: bool
    
    class Config:
        from_attributes = True

class AttemptCreate(BaseModel):
    word_id: int
    quality: int  # 0-5

class AttemptResponse(BaseModel):
    id: int
    word_id: int
    quality: int
    timestamp: datetime
    
    class Config:
        from_attributes = True

class DailyProgressResponse(BaseModel):
    new_words_today: int
    reviews_today: int
    correct_today: int
    day_streak: int
    words_due: int
    
class StatsResponse(BaseModel):
    total_words: int
    mastered_words: int
    learning_words: int
    accuracy: float
    streak_days: int

class SessionQueueWord(BaseModel):
    session_word_id: int
    word_id: int
    id: int
    word_simplified: str
    word_pinyin: str
    word_meaning: str
    hsk_level: str
    is_new: bool
    goal_reviews_today: int
    times_reviewed_today: int
    remaining_reviews: int

class SessionQueueResponse(BaseModel):
    session_date: date
    words: List[SessionQueueWord]
    new_words_count: int
    review_words_count: int
    total_remaining: int

class UserSettingsResponse(BaseModel):
    daily_new_words_limit: int
    
    class Config:
        from_attributes = True

class UserSettingsUpdate(BaseModel):
    daily_new_words_limit: int
