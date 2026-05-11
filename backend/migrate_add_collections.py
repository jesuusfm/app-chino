"""
Migration script to add vocab_collections and collection_words tables
"""

import sqlite3
import os

def migrate_database(db_path):
    """Add vocab_collections and collection_words tables to database"""
    
    if not os.path.exists(db_path):
        print(f"Database not found: {db_path}")
        return False
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        # Check if vocab_collections table already exists
        cursor.execute("""
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name='vocab_collections'
        """)
        
        if cursor.fetchone():
            print(f"vocab_collections table already exists in {db_path}")
        else:
            # Create vocab_collections table
            cursor.execute("""
                CREATE TABLE vocab_collections (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    name VARCHAR NOT NULL,
                    description TEXT,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users(id)
                )
            """)
            print(f"Created vocab_collections table in {db_path}")
        
        # Check if collection_words table already exists
        cursor.execute("""
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name='collection_words'
        """)
        
        if cursor.fetchone():
            print(f"collection_words table already exists in {db_path}")
        else:
            # Create collection_words table
            cursor.execute("""
                CREATE TABLE collection_words (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    collection_id INTEGER NOT NULL,
                    word_simplified VARCHAR NOT NULL,
                    word_pinyin VARCHAR NOT NULL,
                    word_meaning TEXT NOT NULL,
                    hsk_level VARCHAR,
                    added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (collection_id) REFERENCES vocab_collections(id) ON DELETE CASCADE
                )
            """)
            print(f"Created collection_words table in {db_path}")
        
        conn.commit()
        print(f"Migration completed successfully for {db_path}")
        return True
        
    except sqlite3.Error as e:
        print(f"Error migrating {db_path}: {e}")
        conn.rollback()
        return False
        
    finally:
        conn.close()

if __name__ == "__main__":
    # Migrate both databases
    databases = [
        "hsk_learning.db",
        "chinese_learning.db"
    ]
    
    print("Starting collections table migration...")
    
    for db_name in databases:
        db_path = os.path.join(os.path.dirname(__file__), db_name)
        print(f"\nMigrating {db_name}...")
        migrate_database(db_path)
    
    print("\nMigration process completed!")
