import requests
import uuid

BASE_URL = "http://localhost:8000/api"

def test_registration():
    email = f"test_{uuid.uuid4().hex[:6]}@example.com"
    password = "testpassword123"
    
    print(f"Testing registration with email: {email}")
    try:
        response = requests.post(f"{BASE_URL}/auth/register", json={
            "email": email,
            "password": password
        })
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.json()}")
        
        if response.status_code == 200:
            print("Registration SUCCESS")
            return email, password
        else:
            print("Registration FAILED")
            return None, None
    except Exception as e:
        print(f"Error: {e}")
        return None, None

def test_guest_analyze():
    print("\nTesting Guest Analysis (no token)")
    try:
        response = requests.post(f"{BASE_URL}/analyze", json={
            "url": "http://google.com"
        })
        print(f"Status Code: {response.status_code}")
        print(f"Response keys: {response.json().keys()}")
        
        if response.status_code == 200:
            print("Guest Analysis SUCCESS")
        else:
            print(f"Guest Analysis FAILED: {response.json()}")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    email, pwd = test_registration()
    test_guest_analyze()
