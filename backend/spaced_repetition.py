from datetime import datetime, timedelta
from typing import Tuple

def calculate_next_review(quality: int, easiness_factor: float, interval: int, repetitions: int) -> Tuple[float, int, int]:
    """
    SM-2 Spaced Repetition Algorithm
    
    Args:
        quality: 0-5 (quality of recall)
        easiness_factor: current EF
        interval: current interval in days
        repetitions: number of correct repetitions
    
    Returns:
        Tuple of (new_ef, new_interval, new_repetitions)
    """
    
    # Update easiness factor
    new_ef = easiness_factor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
    
    # EF should be at least 1.3
    if new_ef < 1.3:
        new_ef = 1.3
    
    # Calculate new interval and repetitions
    if quality < 3:
        # Reset if quality is too low
        new_repetitions = 0
        new_interval = 1
    else:
        new_repetitions = repetitions + 1
        
        if new_repetitions == 1:
            new_interval = 1
        elif new_repetitions == 2:
            new_interval = 6
        else:
            new_interval = round(interval * new_ef)
    
    return new_ef, new_interval, new_repetitions

def get_next_review_date(interval: int) -> datetime:
    """Calculate the next review date based on interval"""
    return datetime.utcnow() + timedelta(days=interval)

def is_word_due(next_review: datetime) -> bool:
    """Check if a word is due for review"""
    return datetime.utcnow() >= next_review
