import sqlite3
import os

DB_FILE = "history.db"

def migrate():
    if not os.path.exists(DB_FILE):
        print(f"Database {DB_FILE} not found. Skipping migration.")
        return

    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    
    try:
        # Add username column
        print("Adding 'username' column to 'users' table...")
        c.execute("ALTER TABLE users ADD COLUMN username TEXT")
        print("Success.")
        
        # Backfill username with email prefix
        print("Backfilling usernames...")
        c.execute("SELECT id, email FROM users")
        users = c.fetchall()
        for user_id, email in users:
            username = email.split('@')[0]
            c.execute("UPDATE users SET username = ? WHERE id = ?", (username, user_id))
        
        conn.commit()
        print(f"Migration complete. Backfilled {len(users)} users.")
        
    except sqlite3.OperationalError as e:
        if "duplicate column name" in str(e):
            print("Column 'username' already exists. Skipping.")
        else:
            print(f"Migration error: {e}")
    finally:
        conn.close()

if __name__ == "__main__":
    migrate()
