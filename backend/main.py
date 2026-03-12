from fastapi import FastAPI, HTTPException, UploadFile, File, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn
import uuid
import re
import io
import csv
from typing import List, Optional
from datetime import datetime, timedelta
import json
import sqlite3
import time
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm

# Auth Config
SECRET_KEY = "phishing-detector-super-secret-key-replace-in-prod"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7 # 1 week

pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")
optional_oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)

# Import ML components
from ml.features import URLFeatureExtractor
from ml.models import TriModelEnsemble
from ml.domain_intel import get_full_domain_intel

app = FastAPI(title="URL Phishing Detector API", version="2.0")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:3000", "chrome-extension://*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize the ML systems
extractor = URLFeatureExtractor()
ensemble = TriModelEnsemble()
ensemble.load_models(
    rf_path="models/rf_model.pkl",
    cnn_path="models/cnn_model.pth"
)

# Setup SQLite Database
DB_FILE = "history.db"

def init_db():
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    c.execute('''
        CREATE TABLE IF NOT EXISTS history (
            id TEXT PRIMARY KEY,
            url TEXT,
            label TEXT,
            score REAL,
            timestamp TEXT,
            data_json TEXT,
            user_id TEXT
        )
    ''')
    c.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE,
            username TEXT,
            password_hash TEXT,
            tier TEXT DEFAULT 'free',
            created_at TEXT
        )
    ''')
    c.execute('''
        CREATE TABLE IF NOT EXISTS guest_usage (
            ip TEXT PRIMARY KEY,
            count INTEGER DEFAULT 0,
            last_scan TEXT
        )
    ''')
    conn.commit()
    conn.close()

init_db()

# --- Pydantic Models ---
class UserRegister(BaseModel):
    email: str
    username: str
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    username: Optional[str] = None
    tier: str

class Token(BaseModel):
    access_token: str
    token_type: str

class AnalyzeParams(BaseModel):
    url: str
    context: Optional[str] = None

class EmailScanParams(BaseModel):
    body: str

class BatchAnalyzeParams(BaseModel):
    urls: List[str]

class ReportParams(BaseModel):
    analysis_id: str
    user_label: str
    notes: Optional[str] = None

class ReportParams(BaseModel):
    analysis_id: str
    user_label: str
    notes: Optional[str] = None

# --- Auth Helpers ---
def get_password_hash(password):
    return pwd_context.hash(password)

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=401,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if not user_id:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    c.execute('SELECT id, email, tier, username FROM users WHERE id = ?', (user_id,))
    user = c.fetchone()
    conn.close()
    
    if user is None:
        raise credentials_exception
    
    tier = user[2]
    # HARDCODE OWNER ACCESS
    if user[1].lower() == "himdhi2003@gmail.com" or user[1].lower() == "himanshuwiz@ptaxis":
        tier = "pro"
        
    return {"id": user[0], "email": user[1], "tier": tier, "username": user[3]}

async def get_user_or_guest(token: Optional[str] = Depends(optional_oauth2_scheme)):
    if not token:
        return None
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if not user_id:
            return None
            
        conn = sqlite3.connect(DB_FILE)
        c = conn.cursor()
        c.execute('SELECT id, email, tier, username FROM users WHERE id = ?', (user_id,))
        user = c.fetchone()
        conn.close()
        
        if user:
            tier = user[2]
            if user[1].lower() == "himdhi2003@gmail.com" or user[1].lower() == "himanshuwiz@ptaxis":
                tier = "pro"
            return {"id": user[0], "email": user[1], "tier": tier, "username": user[3]}
    except:
        return None
    return None

# --- Shared Analysis Helper ---
def _analyze_single_url(url: str, context: str = "") -> dict:
    """Core analysis logic shared by all endpoints."""
    features = extractor.extract_features(url)
    ml_result = ensemble.predict(url, features, context)

    response = {
        "id": str(uuid.uuid4()),
        "url": url,
        "label": ml_result["label"],
        "score": round(ml_result["score"] * 100, 1),
        "explanation": f"The Tri-Model ensemble flagged this as {ml_result['label']} based on deep structural analysis and contextual logic.",
        "timestamp": datetime.now().isoformat(),
        "features": [
            {
                "name": "Suspicious TLD",
                "value": "Yes" if features['has_suspicious_tld'] else "No",
                "impact": "high" if features['has_suspicious_tld'] else "low"
            },
            {
                "name": "Length Anomaly",
                "value": str(features['url_length']),
                "impact": "high" if features['url_length'] > 75 else "low"
            },
            {
                "name": "Subdomains",
                "value": str(features['num_subdomains']),
                "impact": "medium" if features['num_subdomains'] > 2 else "low"
            },
            {
                "name": "Typosquatting Detected",
                "value": "Yes" if features.get('has_typosquatting', 0) else "No",
                "impact": "high" if features.get('has_typosquatting', 0) else "low"
            },
            {
                "name": "Homoglyph Attack",
                "value": "Yes" if features.get('has_homoglyph', 0) else "No",
                "impact": "high" if features.get('has_homoglyph', 0) else "low"
            },
            {
                "name": "URL Shortener",
                "value": "Yes" if features.get('is_shortened', 0) else "No",
                "impact": "medium" if features.get('is_shortened', 0) else "low"
            },
            {
                "name": "AI Model Confidence (RF/CNN/NLP)",
                "value": f"{ml_result['breakdown']['rf_probability']:.2f} / {ml_result['breakdown']['cnn_probability']:.2f} / {ml_result['breakdown']['nlp_probability']:.2f}",
                "impact": "high"
            }
        ],
        "checks": [
            {
                "id": "ml-lexical",
                "title": "Random Forest Lexical Analysis",
                "status": "passed" if ml_result['breakdown']['rf_probability'] < 0.5 else "failed",
                "details": "Checking for known phishing structures and keyword stuffing."
            },
            {
                "id": "ml-structural",
                "title": "CNN Structural Analysis",
                "status": "passed" if ml_result['breakdown']['cnn_probability'] < 0.5 else "failed",
                "details": "Deep neural scan of character sequences."
            },
            {
                "id": "ml-semantic",
                "title": "DistilBERT Semantic Analysis",
                "status": "passed" if ml_result['breakdown']['nlp_probability'] < 0.5 else "warning",
                "details": "Transformer analysis of associated context."
            }
        ]
    }
    return response

# --- Usage tracking (Phase 9 & 10) ---
def check_usage(user_id: str, tier: str):
    if tier == 'pro':
        return True # Pro users have unlimited scans
        
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    
    # Count scans in last 24h
    c.execute('''
        SELECT COUNT(*) FROM history 
        WHERE user_id = ? AND timestamp > datetime('now', '-1 day')
    ''', (user_id,))
    count = c.fetchone()[0]
    conn.close()
    
    if count >= 5: # Limit for free tier
        return False
    return True

def check_guest_usage(ip: str):
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    
    # Reset count if last scan was > 24h ago
    c.execute('SELECT count, last_scan FROM guest_usage WHERE ip = ?', (ip,))
    row = c.fetchone()
    
    now = datetime.now().isoformat()
    if row:
        count, last_scan = row
        last_dt = datetime.fromisoformat(last_scan)
        if datetime.now() - last_dt > timedelta(days=1):
            c.execute('UPDATE guest_usage SET count = 0, last_scan = ? WHERE ip = ?', (now, ip))
            conn.commit()
            count = 0
            
        if count >= 5:
            conn.close()
            return False, count
            
        c.execute('UPDATE guest_usage SET count = count + 1, last_scan = ? WHERE ip = ?', (now, ip))
    else:
        c.execute('INSERT INTO guest_usage (ip, count, last_scan) VALUES (?, 1, ?)', (ip, now))
        count = 0 # current count before increment was 0
        
    conn.commit()
    conn.close()
    return True, count + 1

# --- URL Extraction Helper ---
def _extract_urls_from_text(text: str) -> list[str]:
    """Extract all URLs from a block of text using regex."""
    url_pattern = re.compile(
        r'https?://[^\s<>"\')\]]+|'
        r'www\.[^\s<>"\')\]]+\.[^\s<>"\')\]]+',
        re.IGNORECASE
    )
    urls = url_pattern.findall(text)
    # Normalize: add http:// to www. urls
    normalized = []
    for url in urls:
        url = url.rstrip('.,;:!?')
        if url.startswith('www.'):
            url = 'http://' + url
        normalized.append(url)
    return list(dict.fromkeys(normalized))  # Deduplicate preserving order


# ===================== ENDPOINTS =====================

from fastapi import Request

@app.post("/api/analyze")
async def analyze_url(params: AnalyzeParams, request: Request, current_user: Optional[dict] = Depends(get_user_or_guest)):
    try:
        user_id = None
        if current_user:
            user_id = current_user["id"]
            if not check_usage(user_id, current_user["tier"]):
                raise HTTPException(status_code=403, detail="Daily scan limit reached. Please upgrade to Pro.")
        else:
            # Guest usage tracking
            client_ip = request.client.host
            allowed, count = check_guest_usage(client_ip)
            if not allowed:
                raise HTTPException(status_code=403, detail="Guest limit reached. Please sign up for more free scans!")
            user_id = f"guest_{client_ip}"
            
        response = _analyze_single_url(params.url, params.context or "")
        
        # Save to SQLite
        conn = sqlite3.connect(DB_FILE)
        c = conn.cursor()
        c.execute('''
            INSERT INTO history (id, url, label, score, timestamp, data_json, user_id)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', (
            response["id"],
            response["url"],
            response["label"],
            response["score"],
            response["timestamp"],
            json.dumps(response),
            user_id
        ))
        conn.commit()
        conn.close()
        
        return response
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/analyze-email")
async def analyze_email(params: EmailScanParams, current_user: dict = Depends(get_current_user)):
    """Scan an email body: extract all URLs and analyze each one."""
    try:
        urls = _extract_urls_from_text(params.body)
        if not urls:
            return {
                "urls_found": 0,
                "results": [],
                "summary": "No URLs were found in the provided text."
            }

        results = []
        for url in urls:
            try:
                result = _analyze_single_url(url, params.body)
                results.append(result)
                
                # Save to SQLite
                conn = sqlite3.connect(DB_FILE)
                c = conn.cursor()
                c.execute('''
                    INSERT INTO history (id, url, label, score, timestamp, data_json, user_id)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                ''', (result["id"], result["url"], result["label"], result["score"], result["timestamp"], json.dumps(result), current_user["id"]))
                conn.commit()
                conn.close()
                
            except Exception:
                results.append({
                    "id": str(uuid.uuid4()),
                    "url": url,
                    "label": "suspicious",
                    "score": 50,
                    "explanation": "Could not fully analyze this URL.",
                    "timestamp": datetime.now().isoformat(),
                    "features": [],
                    "checks": []
                })

        # Sort by risk score (highest risk first)
        results.sort(key=lambda r: r["score"], reverse=True)

        worst = results[0] if results else None
        malicious_count = sum(1 for r in results if r["label"] == "malicious")
        suspicious_count = sum(1 for r in results if r["label"] == "suspicious")

        if malicious_count > 0:
            summary = f"⚠️ Found {len(urls)} URLs. {malicious_count} are potentially malicious! Exercise extreme caution."
        elif suspicious_count > 0:
            summary = f"Found {len(urls)} URLs. {suspicious_count} look suspicious. Proceed with caution."
        else:
            summary = f"Found {len(urls)} URLs. All appear safe."

        return {
            "urls_found": len(urls),
            "results": results,
            "summary": summary,
            "worst_url": worst
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/analyze-batch")
async def analyze_batch(params: BatchAnalyzeParams, current_user: dict = Depends(get_current_user)):
    """Analyze a list of URLs in batch."""
    try:
        if current_user["tier"] != "pro":
             raise HTTPException(status_code=403, detail="Batch analysis is a Pro feature. Please upgrade.")
             
        results = []
        for url in params.urls[:100]:  # Cap at 100 URLs
            try:
                result = _analyze_single_url(url)
                results.append(result)
                
                # Save to SQLite
                conn = sqlite3.connect(DB_FILE)
                c = conn.cursor()
                c.execute('''
                    INSERT INTO history (id, url, label, score, timestamp, data_json, user_id)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                ''', (result["id"], result["url"], result["label"], result["score"], result["timestamp"], json.dumps(result), current_user["id"]))
                conn.commit()
                conn.close()
                
            except Exception:
                results.append({
                    "id": str(uuid.uuid4()),
                    "url": url,
                    "label": "suspicious",
                    "score": 50,
                    "explanation": "Analysis failed for this URL.",
                    "timestamp": datetime.now().isoformat(),
                    "features": [],
                    "checks": []
                })

        malicious_count = sum(1 for r in results if r["label"] == "malicious")
        safe_count = sum(1 for r in results if r["label"] == "safe")

        return {
            "total": len(results),
            "results": results,
            "summary": {
                "safe": safe_count,
                "suspicious": len(results) - safe_count - malicious_count,
                "malicious": malicious_count
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/analyze-csv")
async def analyze_csv(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    """Upload a CSV file with URLs and get batch analysis."""
    try:
        if current_user["tier"] != "pro":
             raise HTTPException(status_code=403, detail="CSV Batch analysis is a Pro feature. Please upgrade.")
             
        content = await file.read()
        text = content.decode("utf-8")
        reader = csv.reader(io.StringIO(text))

        urls = []
        for row in reader:
            for cell in row:
                cell = cell.strip()
                if cell and (cell.startswith("http") or cell.startswith("www.") or "." in cell):
                    if not cell.startswith("http"):
                        cell = "http://" + cell
                    urls.append(cell)

        # Deduplicate
        urls = list(dict.fromkeys(urls))[:200]  # Cap at 200

        results = []
        for url in urls:
            try:
                result = _analyze_single_url(url)
                results.append(result)
                # Save to SQLite
                conn = sqlite3.connect(DB_FILE)
                c = conn.cursor()
                c.execute('''
                    INSERT INTO history (id, url, label, score, timestamp, data_json, user_id)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                ''', (result["id"], result["url"], result["label"], result["score"], result["timestamp"], json.dumps(result), current_user["id"]))
                conn.commit()
                conn.close()
            except Exception:
                results.append({
                    "id": str(uuid.uuid4()),
                    "url": url,
                    "label": "suspicious",
                    "score": 50,
                    "explanation": "Analysis failed.",
                    "timestamp": datetime.now().isoformat(),
                    "features": [],
                    "checks": []
                })

        malicious_count = sum(1 for r in results if r["label"] == "malicious")
        safe_count = sum(1 for r in results if r["label"] == "safe")

        return {
            "total": len(results),
            "results": results,
            "summary": {
                "safe": safe_count,
                "suspicious": len(results) - safe_count - malicious_count,
                "malicious": malicious_count
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/history")
async def get_history(limit: int = 50, page: int = 1, current_user: dict = Depends(get_current_user)):
    offset = (page - 1) * limit
    
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    
    # Get total count for THIS user
    c.execute('SELECT COUNT(*) FROM history WHERE user_id = ?', (current_user["id"],))
    total = c.fetchone()[0]
    
    # Get paginated results for THIS user
    c.execute('SELECT data_json FROM history WHERE user_id = ? ORDER BY timestamp DESC LIMIT ? OFFSET ?', (current_user["id"], limit, offset))
    rows = c.fetchall()
    conn.close()
    
    items = [json.loads(row[0]) for row in rows]
    
    return {
        "results": items,
        "total": total,
        "page": page,
        "limit": limit,
        "totalPages": max((total + limit - 1) // limit, 1)
    }


@app.post("/api/report")
async def report_analysis(params: ReportParams):
    print(f"Received report for analysis {params.analysis_id}: {params.user_label}")
    return {"success": True}


@app.get("/api/domain-intel")
async def domain_intel(url: str):
    """Get comprehensive domain intelligence (WHOIS, SSL, DNS, IP) for a URL."""
    try:
        intel = get_full_domain_intel(url)
        return intel
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# --- AUTH ENDPOINTS ---
@app.post("/api/auth/register", response_model=UserResponse)
async def register(user: UserRegister):
    print(f"Registration attempt for: {user.email}")
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    
    # Check if user exists
    c.execute('SELECT id FROM users WHERE email = ?', (user.email,))
    if c.fetchone():
        conn.close()
        print(f"Registration failed: {user.email} already exists")
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    password_hash = get_password_hash(user.password)
    created_at = datetime.now().isoformat()
    
    c.execute('''
        INSERT INTO users (id, email, username, password_hash, created_at)
        VALUES (?, ?, ?, ?, ?)
    ''', (user_id, user.email, user.username, password_hash, created_at))
    
    conn.commit()
    conn.close()
    print(f"User registered successfully: {user.email}")
    return {
        "id": user_id, 
        "email": user.email, 
        "username": user.username,
        "tier": "free"
    }

@app.post("/api/auth/login", response_model=Token)
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    c.execute('SELECT id, password_hash FROM users WHERE email = ?', (form_data.username,))
    user = c.fetchone()
    conn.close()
    
    if not user or not verify_password(form_data.password, user[1]):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    
    access_token = create_access_token(data={"sub": user[0]})
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/api/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return current_user

@app.post("/api/auth/upgrade")
async def upgrade_user(current_user: dict = Depends(get_current_user)):
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    c.execute('UPDATE users SET tier = "pro" WHERE id = ?', (current_user["id"],))
    conn.commit()
    conn.close()
    return {"success": True, "tier": "pro"}


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
