"""
Migration script to add new fields for improved flashcard system
"""
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from database import engine, Base
from models import LearnedWord, SessionWord
import datetime

print("Starting migration for flashcard improvements...")

try:
    # Add new columns to learned_words table
    with engine.connect() as conn:
        print("Adding new columns to learned_words table...")
        
        # Add word_status column
        try:
            conn.execute(text("""
                ALTER TABLE learned_words 
                ADD COLUMN word_status VARCHAR DEFAULT 'learning'
            """))
            conn.commit()
            print("✓ Added word_status column")
        except Exception as e:
            if "duplicate column" in str(e).lower() or "already exists" in str(e).lower():
                print("⚠ word_status column already exists, skipping")
            else:
                raise
        
        # Add times_seen column
        try:
            conn.execute(text("""
                ALTER TABLE learned_words 
                ADD COLUMN times_seen INTEGER DEFAULT 0
            """))
            conn.commit()
            print("✓ Added times_seen column")
        except Exception as e:
            if "duplicate column" in str(e).lower() or "already exists" in str(e).lower():
                print("⚠ times_seen column already exists, skipping")
            else:
                raise
        
        # Add times_failed column
        try:
            conn.execute(text("""
                ALTER TABLE learned_words 
                ADD COLUMN times_failed INTEGER DEFAULT 0
            """))
            conn.commit()
            print("✓ Added times_failed column")
        except Exception as e:
            if "duplicate column" in str(e).lower() or "already exists" in str(e).lower():
                print("⚠ times_failed column already exists, skipping")
            else:
                raise
        
        # Add session_count_today column
        try:
            conn.execute(text("""
                ALTER TABLE learned_words 
                ADD COLUMN session_count_today INTEGER DEFAULT 0
            """))
            conn.commit()
            print("✓ Added session_count_today column")
        except Exception as e:
            if "duplicate column" in str(e).lower() or "already exists" in str(e).lower():
                print("⚠ session_count_today column already exists, skipping")
            else:
                raise
        
        # Add last_session_date column
        try:
            conn.execute(text("""
                ALTER TABLE learned_words 
                ADD COLUMN last_session_date DATETIME
            """))
            conn.commit()
            print("✓ Added last_session_date column")
        except Exception as e:
            if "duplicate column" in str(e).lower() or "already exists" in str(e).lower():
                print("⚠ last_session_date column already exists, skipping")
            else:
                raise
    
    # Create session_words table
    print("\nCreating session_words table...")
    Base.metadata.create_all(bind=engine)
    print("✓ Tables created/updated")
    
    print("\n✅ Migration completed successfully!")
    print("\nNew fields added to learned_words:")
    print("  - word_status (VARCHAR): 'known', 'learning', or 'mastered'")
    print("  - times_seen (INTEGER): How many times the word has been shown")
    print("  - times_failed (INTEGER): How many times rated 0-2")
    print("  - session_count_today (INTEGER): Times shown in today's session")
    print("  - last_session_date (DATETIME): Last session date for resetting count")
    print("\nNew table created:")
    print("  - session_words: Stores daily word selections for consistency")

except Exception as e:
    print(f"\n❌ Migration failed: {e}")
    import traceback
    traceback.print_exc()
