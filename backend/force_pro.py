import sqlite3
import os

DB_FILE = os.path.join(os.path.dirname(__file__), "history.db")

def make_pro(email):
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    # Case-insensitive update just in case
    c.execute('UPDATE users SET tier = "pro" WHERE LOWER(email) = ?', (email.lower(),))
    conn.commit()
    rows = c.rowcount
    
    # Let's also fetch what's in there to be sure
    c.execute('SELECT email, tier FROM users')
    all_users = c.fetchall()
    conn.close()
    
    print(f"Updated {rows} rows for {email}")
    print("All users:", all_users)

make_pro("himdhi2003@gmail.com")
