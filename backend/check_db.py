import sqlite3, os

conn = sqlite3.connect(os.path.join(os.path.dirname(__file__), "history.db"))
c = conn.cursor()

c.execute("SELECT email, password_hash, tier, username FROM users")
rows = c.fetchall()
for r in rows:
    print(f"Email: {r[0]}")
    print(f"Password Hash: {r[1]}")
    print(f"Tier: {r[2]}")
    print(f"Username: {r[3]}")
    print("---")

conn.close()
