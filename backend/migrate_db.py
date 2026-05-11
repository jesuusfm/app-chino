"""
Migration script to add created_at column to learned_words table
"""
import sqlite3
from datetime import datetime

# Connect to the database
conn = sqlite3.connect('hsk_learning.db')
cursor = conn.cursor()

try:
    # Check if created_at column exists
    cursor.execute("PRAGMA table_info(learned_words)")
    columns = [col[1] for col in cursor.fetchall()]
    
    if 'created_at' not in columns:
        print("Adding 'created_at' column to learned_words table...")
        
        # Add the column (SQLite doesn't support DEFAULT CURRENT_TIMESTAMP in ALTER)
        # So we add it with NULL and then update
        cursor.execute("""
            ALTER TABLE learned_words 
            ADD COLUMN created_at TIMESTAMP
        """)
        
        # Update existing rows to have created_at = first_learned
        cursor.execute("""
            UPDATE learned_words 
            SET created_at = first_learned
        """)
        
        conn.commit()
        print("✅ Migration completed successfully!")
        print("   All existing words now have created_at = first_learned")
    else:
        print("✅ Column 'created_at' already exists. No migration needed.")
        
except Exception as e:
    print(f"❌ Error during migration: {e}")
    conn.rollback()
finally:
    conn.close()

print("\nDatabase schema updated. You can now restart the backend.")
