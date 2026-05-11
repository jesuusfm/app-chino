import sqlite3

conn = sqlite3.connect('chinese_learning.db')
cursor = conn.cursor()
cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
tables = cursor.fetchall()
print("Tablas en la base de datos:")
if tables:
    for table in tables:
        print(f"  - {table[0]}")
else:
    print("  (ninguna)")

# También verificar el schema
cursor.execute("SELECT sql FROM sqlite_master WHERE type='table' AND name='users'")
schema = cursor.fetchone()
if schema:
    print(f"\nSchema de 'users':\n{schema[0]}")
    
conn.close()
