"""Database migration script - adds new columns"""
import sqlite3
from passlib.context import CryptContext

db_path = "wildguard.db"
conn    = sqlite3.connect(db_path)
cur     = conn.cursor()

migrations = [
    ("alerts",            "escalation_count", "INTEGER DEFAULT 0"),
    ("alerts",            "escalated_at",     "DATETIME"),
    ("detection_details", "behavior",         "VARCHAR(50) DEFAULT 'unknown'"),
]

for table, column, col_def in migrations:
    try:
        cur.execute(f"ALTER TABLE {table} ADD COLUMN {column} {col_def}")
        print(f"Added {column} to {table}")
    except Exception as e:
        print(f"  Skipped {column}: {e}")

# Create users table
cur.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username VARCHAR(100) UNIQUE NOT NULL,
        hashed_password VARCHAR(255) NOT NULL,
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
""")
print("Users table ready")

conn.commit()

# Seed admin user Adi/Adi
pwd    = CryptContext(schemes=["bcrypt"], deprecated="auto")
hashed = pwd.hash("Adi")
try:
    cur.execute(
        "INSERT OR IGNORE INTO users (username, hashed_password, is_active) VALUES (?, ?, 1)",
        ("Adi", hashed)
    )
    conn.commit()
    rows = cur.execute("SELECT id, username, is_active FROM users").fetchall()
    print(f"Users in DB: {rows}")
except Exception as e:
    print(f"User seed error: {e}")

conn.close()
print("Migration complete!")
