"""
Migration script to add day_streak column to daily_progress table
Run this once to update the database schema
"""
import sqlite3
from pathlib import Path

def migrate():
    # Migrate both databases
    db_files = ["hsk_learning.db", "chinese_learning.db"]
    base_path = Path(__file__).parent.parent
    
    for db_name in db_files:
        db_path = base_path / db_name
        
        if not db_path.exists():
            print(f"⚠️  Database not found: {db_path}")
            continue
        
        print(f"\n📁 Migrating {db_name}...")
        conn = sqlite3.connect(str(db_path))
        cursor = conn.cursor()
        
        try:
            # Check if column already exists
            cursor.execute("PRAGMA table_info(daily_progress)")
            columns = [row[1] for row in cursor.fetchall()]
            
            if 'day_streak' in columns:
                print(f"✅ Column 'day_streak' already exists in {db_name}")
            else:
                # Add day_streak column
                cursor.execute("""
                    ALTER TABLE daily_progress 
                    ADD COLUMN day_streak INTEGER DEFAULT 0
                """)
                print(f"✅ Added 'day_streak' column to {db_name}")
            
            conn.commit()
            
        except Exception as e:
            print(f"❌ Migration failed for {db_name}: {e}")
            conn.rollback()
        finally:
            conn.close()
    
    print("\n✅ Migration completed for all databases")

if __name__ == "__main__":
    migrate()
