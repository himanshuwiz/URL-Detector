/**
 * Popup Script
 * Handles user interactions, authentication, and analysis in the extension popup.
 */

document.addEventListener('DOMContentLoaded', () => {
    const urlInput = document.getElementById('url-input');
    const analyzeBtn = document.getElementById('analyze-btn');
    const scanPageBtn = document.getElementById('scan-page-btn');
    const resultSection = document.getElementById('result-section');
    const resultCard = document.getElementById('result-card');
    const resultLabel = document.getElementById('result-label');
    const resultScore = document.getElementById('result-score');
    const resultUrl = document.getElementById('result-url');
    const resultExplanation = document.getElementById('result-explanation');
    const resultLink = document.getElementById('result-link');
    const loading = document.getElementById('loading');
    const errorToast = document.getElementById('error-toast');
    const statusDot = document.getElementById('status-dot');
    const autoScanToggle = document.getElementById('auto-scan');

    // Auth elements
    const authLoggedOut = document.getElementById('auth-loggedout');
    const authLoggedIn = document.getElementById('auth-loggedin');
    const showLoginBtn = document.getElementById('show-login-btn');
    const loginForm = document.getElementById('login-form');
    const loginEmail = document.getElementById('login-email');
    const loginPassword = document.getElementById('login-password');
    const loginBtn = document.getElementById('login-btn');
    const cancelLoginBtn = document.getElementById('cancel-login-btn');
    const loginError = document.getElementById('login-error');
    const logoutBtn = document.getElementById('logout-btn');
    const userName = document.getElementById('user-name');
    const userTier = document.getElementById('user-tier');
    const userAvatar = document.getElementById('user-avatar');

    // ─── Init ───
    checkBackendStatus();
    loadAuthState();

    chrome.storage.local.get(['autoScan'], (result) => {
        autoScanToggle.checked = result.autoScan !== false;
    });

    // ─── Auth UI ───
    function loadAuthState() {
        chrome.runtime.sendMessage({ action: 'getAuth' }, (response) => {
            if (response && response.token && response.user) {
                showLoggedIn(response.user);
            } else {
                showLoggedOut();
            }
        });
    }

    function showLoggedIn(user) {
        authLoggedOut.classList.add('hidden');
        authLoggedIn.classList.remove('hidden');
        userName.textContent = user.username || user.email.split('@')[0];
        userAvatar.textContent = (user.username || user.email)[0].toUpperCase();
        const tierText = (user.tier || 'free').toUpperCase();
        userTier.textContent = tierText;
        userTier.className = `user-tier ${user.tier || 'free'}`;
    }

    function showLoggedOut() {
        authLoggedOut.classList.remove('hidden');
        authLoggedIn.classList.add('hidden');
        loginForm.classList.add('hidden');
        loginError.classList.add('hidden');
    }

    showLoginBtn.addEventListener('click', () => {
        loginForm.classList.remove('hidden');
        showLoginBtn.style.display = 'none';
        loginEmail.focus();
    });

    cancelLoginBtn.addEventListener('click', () => {
        loginForm.classList.add('hidden');
        showLoginBtn.style.display = '';
        loginError.classList.add('hidden');
    });

    loginBtn.addEventListener('click', handleLogin);
    loginPassword.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleLogin();
    });

    async function handleLogin() {
        const email = loginEmail.value.trim();
        const password = loginPassword.value.trim();

        if (!email || !password) {
            showLoginError('Please enter email and password');
            return;
        }

        loginBtn.disabled = true;
        loginBtn.textContent = '...';
        loginError.classList.add('hidden');

        try {
            const result = await chrome.runtime.sendMessage({
                action: 'login',
                email,
                password
            });

            if (result.error) {
                showLoginError(result.error);
            } else if (result.success) {
                showLoggedIn(result.user);
                loginEmail.value = '';
                loginPassword.value = '';
            }
        } catch (err) {
            const msg = (err && typeof err === 'object' && err.message) ? err.message : String(err);
            showLoginError(msg || 'Connection failed');
        } finally {
            loginBtn.disabled = false;
            loginBtn.textContent = 'Sign In';
        }
    }

    function showLoginError(msg) {
        loginError.textContent = msg;
        loginError.classList.remove('hidden');
    }

    logoutBtn.addEventListener('click', async () => {
        await chrome.runtime.sendMessage({ action: 'logout' });
        showLoggedOut();
    });

    // ─── Analysis ───
    analyzeBtn.addEventListener('click', () => analyze());

    urlInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') analyze();
    });

    scanPageBtn.addEventListener('click', () => {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]) {
                chrome.tabs.sendMessage(tabs[0].id, { action: 'scanPage' });
                scanPageBtn.textContent = '✅ Scanning started!';
                setTimeout(() => {
                    scanPageBtn.textContent = '🔍 Scan Links on This Page';
                }, 2000);
            }
        });
    });

    autoScanToggle.addEventListener('change', () => {
        chrome.storage.local.set({ autoScan: autoScanToggle.checked });
    });

    async function analyze() {
        let url = urlInput.value.trim();
        if (!url) {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (tab?.url) {
                url = tab.url;
                urlInput.value = url;
            } else {
                showError('Please enter a URL');
                return;
            }
        }

        if (!url.startsWith('http://') && !url.startsWith('https://')) {
            url = 'https://' + url;
        }

        showLoading(true);
        hideError();

        try {
            const result = await chrome.runtime.sendMessage({
                action: 'analyzeUrl',
                url: url
            });

            if (result.error) {
                throw new Error(result.error);
            }

            showResult(result);
        } catch (err) {
            showError(err.message || 'Analysis failed. Is the backend running?');
        } finally {
            showLoading(false);
        }
    }

    function showResult(result) {
        resultSection.classList.remove('hidden');
        resultCard.className = `result-card ${result.label}`;
        resultLabel.className = `result-label ${result.label}`;
        resultScore.className = `result-score ${result.label}`;
        resultLabel.textContent = result.label.toUpperCase();
        resultScore.textContent = result.score.toFixed(1);
        resultUrl.textContent = result.url;
        resultExplanation.textContent = result.explanation || '';
        resultLink.href = `http://localhost:3000/analyze?url=${encodeURIComponent(result.url)}`;
    }

    function showLoading(show) {
        loading.classList.toggle('hidden', !show);
    }

    function showError(message) {
        errorToast.textContent = message;
        errorToast.classList.remove('hidden');
        setTimeout(() => errorToast.classList.add('hidden'), 4000);
    }

    function hideError() {
        errorToast.classList.add('hidden');
    }

    async function checkBackendStatus() {
        try {
            const response = await fetch('http://localhost:8000/api/history?limit=1');
            statusDot.classList.toggle('offline', !response.ok);
        } catch {
            statusDot.classList.add('offline');
        }
    }
});
