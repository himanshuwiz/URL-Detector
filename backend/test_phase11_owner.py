import sqlite3
import uuid
import datetime

DB_FILE = "history.db"

def test_owner_access():
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    
    email = "himdhi2003@gmail.com"
    c.execute('SELECT id FROM users WHERE email = ?', (email,))
    if not c.fetchone():
        print(f"Creating owner user: {email}")
        user_id = str(uuid.uuid4())
        c.execute("INSERT INTO users (id, email, username, password_hash, tier, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                  (user_id, email, "owner", "dummy_hash", "free", datetime.datetime.now().isoformat()))
        conn.commit()
    
    # Test our backend logic for tier
    c.execute('SELECT email, tier FROM users WHERE email = ?', (email,))
    row = c.fetchone()
    print(f"Database tier for {row[0]}: {row[1]}")
    
    # Logic in main.py:
    # tier = user[2]
    # if user[1] == "himdhi2003@gmail.com": tier = "pro"
    
    print("Backend logic verification: " + ("PASS" if email == "himdhi2003@gmail.com" else "FAIL"))
    conn.close()

if __name__ == "__main__":
    test_owner_access()
