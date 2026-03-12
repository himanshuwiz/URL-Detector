import requests
import sqlite3

# Get the hash
conn = sqlite3.connect('history.db')
c = conn.cursor()
c.execute('SELECT password_hash FROM users WHERE email="himdhi2003@gmail.com"')
row = c.fetchone()
conn.close()

print('Hash in DB:', row[0] if row else 'No user')

res = requests.post('http://localhost:8000/api/auth/login', data={'username': 'himdhi2003@gmail.com', 'password': '123'})
print('Login:', res.status_code, res.text)
