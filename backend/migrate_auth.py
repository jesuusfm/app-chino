"""
Migration script to add authentication fields to users table
"""
import sqlite3
from datetime import datetime

# Connect to the database
conn = sqlite3.connect('hsk_learning.db')
cursor = conn.cursor()

try:
    # Check existing columns
    cursor.execute("PRAGMA table_info(users)")
    columns = {col[1]: col for col in cursor.fetchall()}
    
    print("Current columns:", list(columns.keys()))
    
    # Add email column if missing
    if 'email' not in columns:
        print("Adding 'email' column...")
        cursor.execute("ALTER TABLE users ADD COLUMN email TEXT")
        cursor.execute("UPDATE users SET email = username || '@temp.com' WHERE email IS NULL")
    
    # Add hashed_password column if missing
    if 'hashed_password' not in columns:
        print("Adding 'hashed_password' column...")
        cursor.execute("ALTER TABLE users ADD COLUMN hashed_password TEXT")
        # Set a default hashed password for existing users (bcrypt hash of "password123")
        default_hash = "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5NU7O4RgJZKpO"
        cursor.execute(f"UPDATE users SET hashed_password = '{default_hash}' WHERE hashed_password IS NULL")
    
    # Add role column if missing
    if 'role' not in columns:
        print("Adding 'role' column...")
        cursor.execute("ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'free'")
        cursor.execute("UPDATE users SET role = 'free' WHERE role IS NULL")
    
    # Add is_active column if missing
    if 'is_active' not in columns:
        print("Adding 'is_active' column...")
        cursor.execute("ALTER TABLE users ADD COLUMN is_active INTEGER DEFAULT 1")
        cursor.execute("UPDATE users SET is_active = 1 WHERE is_active IS NULL")
    
    # Add subscription_expires column if missing
    if 'subscription_expires' not in columns:
        print("Adding 'subscription_expires' column...")
        cursor.execute("ALTER TABLE users ADD COLUMN subscription_expires TIMESTAMP")
    
    conn.commit()
    print("\n✅ Migration completed successfully!")
    print("\nNOTE: Existing users have been set with:")
    print("  - Email: username@temp.com")
    print("  - Password: password123")
    print("  - Role: free")
    print("\nPlease have users reset their passwords after first login.")
    
except Exception as e:
    print(f"❌ Error during migration: {e}")
    conn.rollback()
finally:
    conn.close()

print("\nDatabase schema updated. You can now restart the backend.")
