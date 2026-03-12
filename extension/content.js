/**
 * Content Script
 * Scans all links on the page and injects risk badges next to them.
 */

(function () {
    'use strict';

    // Don't run on our own app
    if (window.location.hostname === 'localhost' && (window.location.port === '3000' || window.location.port === '5173')) {
        return;
    }

    const BADGE_CLASS = 'upd-risk-badge';
    const SCANNED_ATTR = 'data-upd-scanned';
    let isScanning = false;

    // Collect all unique external links on the page
    function getExternalLinks() {
        const links = document.querySelectorAll(`a[href]:not([${SCANNED_ATTR}])`);
        const urls = new Map();

        links.forEach(link => {
            const href = link.href;
            if (!href || href.startsWith('javascript:') || href.startsWith('#') || href.startsWith('mailto:')) return;
            if (href.startsWith('chrome') || href.startsWith('about:')) return;

            try {
                const url = new URL(href);
                if (url.hostname === window.location.hostname) return; // Skip same-domain links
                if (!urls.has(href)) {
                    urls.set(href, []);
                }
                urls.get(href).push(link);
            } catch (e) {
                // Invalid URL, skip
            }
        });

        return urls;
    }

    // Create a risk badge element
    function createBadge(result) {
        const badge = document.createElement('span');
        badge.className = BADGE_CLASS;

        let color, symbol, title;
        if (result.label === 'safe') {
            color = '#10b981';
            symbol = '✓';
            title = `Safe (${result.score.toFixed(1)})`;
        } else if (result.label === 'suspicious') {
            color = '#f59e0b';
            symbol = '!';
            title = `Suspicious (${result.score.toFixed(1)})`;
        } else {
            color = '#ef4444';
            symbol = '✕';
            title = `Malicious (${result.score.toFixed(1)})`;
        }

        badge.style.cssText = `
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: ${color};
      color: white;
      font-size: 10px;
      font-weight: bold;
      margin-left: 4px;
      cursor: help;
      vertical-align: middle;
      line-height: 1;
      font-family: system-ui, sans-serif;
      flex-shrink: 0;
      box-shadow: 0 1px 3px rgba(0,0,0,0.2);
    `;
        badge.textContent = symbol;
        badge.title = title;

        // Click to show details
        badge.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            showDetailPopup(result, badge);
        });

        return badge;
    }

    // Show a detail popup anchored near a badge
    function showDetailPopup(result, anchorEl) {
        // Remove any existing popup
        const existing = document.querySelector('.upd-detail-popup');
        if (existing) existing.remove();

        const popup = document.createElement('div');
        popup.className = 'upd-detail-popup';

        const labelColor = result.label === 'safe' ? '#10b981' : result.label === 'suspicious' ? '#f59e0b' : '#ef4444';

        popup.innerHTML = `
      <div style="padding: 12px; max-width: 300px; font-family: system-ui, -apple-system, sans-serif; font-size: 13px; color: #333;">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;">
          <span style="font-weight: 700; text-transform: uppercase; color: ${labelColor}; font-size: 12px; letter-spacing: 0.5px;">${result.label}</span>
          <span style="font-size: 18px; font-weight: 800; color: ${labelColor};">${result.score.toFixed(1)}</span>
        </div>
        <div style="font-size: 11px; color: #666; word-break: break-all; margin-bottom: 8px; padding: 6px; background: #f5f5f5; border-radius: 6px; font-family: monospace;">${result.url}</div>
        <div style="font-size: 11px; color: #888;">${result.explanation || ''}</div>
        <div style="margin-top: 8px; text-align: right;">
          <a href="http://localhost:3000/analyze?url=${encodeURIComponent(result.url)}" target="_blank" style="font-size: 11px; color: #3b82f6; text-decoration: none; font-weight: 600;">View Full Analysis →</a>
        </div>
      </div>
    `;

        popup.style.cssText = `
      position: fixed;
      z-index: 2147483647;
      background: white;
      border-radius: 12px;
      box-shadow: 0 8px 30px rgba(0,0,0,0.15), 0 0 0 1px rgba(0,0,0,0.05);
      overflow: hidden;
    `;

        document.body.appendChild(popup);

        // Position near the badge
        const rect = anchorEl.getBoundingClientRect();
        popup.style.top = `${rect.bottom + 8}px`;
        popup.style.left = `${Math.min(rect.left, window.innerWidth - 320)}px`;

        // Close on click outside
        const closeHandler = (e) => {
            if (!popup.contains(e.target) && e.target !== anchorEl) {
                popup.remove();
                document.removeEventListener('click', closeHandler);
            }
        };
        setTimeout(() => document.addEventListener('click', closeHandler), 100);
    }

    // Main scanning function
    async function scanPage() {
        if (isScanning) return;
        isScanning = true;

        try {
            const linkMap = getExternalLinks();
            if (linkMap.size === 0) {
                isScanning = false;
                return;
            }

            const urls = Array.from(linkMap.keys()).slice(0, 20); // Cap at 20 links per scan

            // Mark links as scanned to avoid re-scanning
            for (const [, elements] of linkMap) {
                elements.forEach(el => el.setAttribute(SCANNED_ATTR, 'true'));
            }

            // Send batch to background worker
            const results = await chrome.runtime.sendMessage({
                action: 'analyzeBatch',
                urls: urls
            });

            if (!results || results.error) {
                console.warn('URL Phishing Detector: Scan failed', results?.error);
                isScanning = false;
                return;
            }

            // Inject badges
            for (const result of results) {
                const linkElements = linkMap.get(result.url);
                if (!linkElements) continue;

                for (const link of linkElements) {
                    // Only add badge if not already added
                    if (!link.querySelector(`.${BADGE_CLASS}`)) {
                        const badge = createBadge(result);
                        link.style.position = link.style.position || 'relative';
                        link.appendChild(badge);
                    }
                }
            }
        } catch (error) {
            console.warn('URL Phishing Detector: Content script error', error);
        }

        isScanning = false;
    }

    // Check settings and scan
    chrome.storage.local.get(['autoScan'], (result) => {
        if (result.autoScan !== false) {
            // Wait for page to settle, then scan
            setTimeout(scanPage, 2000);
        }
    });

    // Listen for manual scan trigger from popup
    chrome.runtime.onMessage.addListener((request) => {
        if (request.action === 'scanPage') {
            // Reset scanned state to re-scan
            document.querySelectorAll(`[${SCANNED_ATTR}]`).forEach(el => {
                el.removeAttribute(SCANNED_ATTR);
                el.querySelectorAll(`.${BADGE_CLASS}`).forEach(b => b.remove());
            });
            scanPage();
        }
    });

    // Observe DOM changes to scan dynamically loaded content
    const observer = new MutationObserver((mutations) => {
        const hasNewLinks = mutations.some(m =>
            Array.from(m.addedNodes).some(n =>
                n.nodeType === 1 && (n.tagName === 'A' || n.querySelector?.('a'))
            )
        );
        if (hasNewLinks) {
            clearTimeout(observer._debounce);
            observer._debounce = setTimeout(scanPage, 3000);
        }
    });
    observer.observe(document.body, { childList: true, subtree: true });
})();
