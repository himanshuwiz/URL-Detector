/**
 * Background Service Worker
 * Handles API communication, caching, auth, and rate limiting for the extension.
 */

const API_BASE = 'http://localhost:8000/api';
const WEB_BASE = 'http://localhost:3000';
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
const urlCache = new Map();

// ─── First Install: Redirect to website registration ───
chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') {
        chrome.tabs.create({ url: `${WEB_BASE}/register?source=extension` });
    }
});

// ─── Auth helpers ───
function getAuthToken() {
    return new Promise((resolve) => {
        chrome.storage.sync.get(['authToken', 'authUser'], (result) => {
            resolve({ token: result.authToken || null, user: result.authUser || null });
        });
    });
}

function saveAuth(token, user) {
    return new Promise((resolve) => {
        chrome.storage.sync.set({ authToken: token, authUser: user }, resolve);
    });
}

function clearAuth() {
    return new Promise((resolve) => {
        chrome.storage.sync.remove(['authToken', 'authUser'], resolve);
    });
}

// ─── Message listener ───
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'analyzeUrl') {
        analyzeUrl(request.url).then(sendResponse).catch(err => {
            sendResponse({ error: err.message });
        });
        return true;
    }

    if (request.action === 'analyzeBatch') {
        analyzeBatch(request.urls).then(sendResponse).catch(err => {
            sendResponse({ error: err.message });
        });
        return true;
    }

    if (request.action === 'getSettings') {
        chrome.storage.local.get(['apiBase', 'autoScan', 'scanThreshold'], (result) => {
            sendResponse({
                apiBase: result.apiBase || API_BASE,
                autoScan: result.autoScan !== false,
                scanThreshold: result.scanThreshold || 10
            });
        });
        return true;
    }

    if (request.action === 'getAuth') {
        getAuthToken().then(sendResponse);
        return true;
    }

    if (request.action === 'login') {
        handleLogin(request.email, request.password).then(sendResponse).catch(err => {
            sendResponse({ error: err.message });
        });
        return true;
    }

    if (request.action === 'logout') {
        clearAuth().then(() => sendResponse({ success: true }));
        return true;
    }

    // Default
    sendResponse({ error: 'Unknown action' });
    return false;
});

// ─── Login handler ───
async function handleLogin(email, password) {
    const settings = await getSettings();
    const apiBase = settings.apiBase || API_BASE;

    // FastAPI OAuth2PasswordRequestForm expects form-urlencoded data
    const formData = new URLSearchParams();
    formData.append('username', email); // OAuth2 uses 'username' field
    formData.append('password', password);

    const response = await fetch(`${apiBase}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData.toString()
    });

    if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.detail || 'Incorrect email or password');
    }

    const loginData = await response.json();
    const token = loginData.access_token;

    // Now fetch full user profile using the token
    const meResponse = await fetch(`${apiBase}/auth/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
    });

    let user = { email, username: email.split('@')[0], tier: 'free' };
    if (meResponse.ok) {
        const meData = await meResponse.json();
        user = {
            email: meData.email || email,
            username: meData.username || email.split('@')[0],
            tier: meData.tier || 'free'
        };
    }

    await saveAuth(token, user);
    return { success: true, user };
}

// ─── Analyze with auth ───
async function analyzeUrl(url) {
    const cached = urlCache.get(url);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
        return cached.data;
    }

    const settings = await getSettings();
    const apiBase = settings.apiBase || API_BASE;
    const { token } = await getAuthToken();

    const headers = { 'Content-Type': 'application/json' };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    try {
        const response = await fetch(`${apiBase}/analyze`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ url })
        });

        if (!response.ok) {
            throw new Error(`API returned ${response.status}`);
        }

        const data = await response.json();
        urlCache.set(url, { data, timestamp: Date.now() });
        return data;
    } catch (error) {
        throw new Error(`Analysis failed: ${error.message}`);
    }
}

async function analyzeBatch(urls) {
    const settings = await getSettings();
    const apiBase = settings.apiBase || API_BASE;
    const { token } = await getAuthToken();

    const headers = { 'Content-Type': 'application/json' };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const uncached = [];
    const results = [];

    for (const url of urls) {
        const cached = urlCache.get(url);
        if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
            results.push(cached.data);
        } else {
            uncached.push(url);
        }
    }

    if (uncached.length > 0) {
        try {
            const response = await fetch(`${apiBase}/analyze-batch`, {
                method: 'POST',
                headers,
                body: JSON.stringify({ urls: uncached })
            });

            if (response.ok) {
                const data = await response.json();
                for (const result of data.results) {
                    urlCache.set(result.url, { data: result, timestamp: Date.now() });
                    results.push(result);
                }
            }
        } catch (error) {
            console.error('Batch analysis failed:', error);
        }
    }

    return results;
}

function getSettings() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['apiBase', 'autoScan', 'scanThreshold'], resolve);
    });
}

// Clean up old cache entries periodically
setInterval(() => {
    const now = Date.now();
    for (const [url, entry] of urlCache.entries()) {
        if (now - entry.timestamp > CACHE_TTL) {
            urlCache.delete(url);
        }
    }
}, 60000);
