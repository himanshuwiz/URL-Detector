import sqlite3
import os
from passlib.context import CryptContext

DB_FILE = os.path.join(os.path.dirname(__file__), "history.db")
pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")

def get_password_hash(password):
    return pwd_context.hash(password)

new_password = "admin"
new_hash = get_password_hash(new_password)

conn = sqlite3.connect(DB_FILE)
c = conn.cursor()

c.execute('UPDATE users SET password_hash = ? WHERE email = ?', (new_hash, 'himdhi2003@gmail.com'))
conn.commit()
rows_affected = c.rowcount
conn.close()

if rows_affected > 0:
    print(f"Password reset successfully! New password is: {new_password}")
else:
    print("User himdhi2003@gmail.com not found!")
