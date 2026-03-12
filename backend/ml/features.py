import urllib.parse
import re
import math
import tldextract
from collections import Counter
import pandas as pd
import numpy as np

class URLFeatureExtractor:
    """
    Extracts lexical and structural features from URLs based on the concepts
    outlined in the research paper (length, dots, special characters, keywords, etc.)
    """
    def __init__(self):
        # A list of suspicious words commonly found in phishing URLs
        self.suspicious_words = [
            'secure', 'account', 'update', 'login', 'signin', 'verify', 
            'banking', 'confirm', 'password', 'credential', 'support', 
            'service', 'recovery', 'auth', 'webscr', 'ebank'
        ]
        
        # Blacklisted / suspicious TLDs (from research standard practices)
        self.suspicious_tlds = ['.tk', '.ml', '.xyz', '.gq', '.ga', '.cf', '.top', '.loan']
        
        # High value targets for typosquatting checks
        self.popular_brands = ['google', 'apple', 'microsoft', 'amazon', 'facebook', 'paypal', 'netflix', 'chase', 'bankofamerica', 'wellsfargo']

    def calculate_entropy(self, text):
        if not text:
            return 0
        entropy = 0
        for x in set(text):
            p_x = float(text.count(x)) / len(text)
            entropy += - p_x * math.log(p_x, 2)
        return entropy

    def extract_features(self, url: str) -> dict:
        """Extracts a dictionary of numerical features from a given URL."""
        if not url.startswith(('http://', 'https://')):
            url = 'http://' + url
            
        parsed = urllib.parse.urlparse(url)
        extracted_tld = tldextract.extract(url)
        
        domain = extracted_tld.domain
        tld = extracted_tld.suffix
        subdomain = extracted_tld.subdomain
        path = parsed.path
        query = parsed.query
        
        # Core Lexical Features
        features = {
            'url_length': len(url),
            'domain_length': len(domain),
            'hostname_length': len(parsed.netloc),
            'path_length': len(path),
            'query_length': len(query),
            
            # Character Counts
            'num_dots': url.count('.'),
            'num_hyphens': url.count('-'),
            'num_at_symbols': url.count('@'),
            'num_question_marks': url.count('?'),
            'num_ampersands': url.count('&'),
            'num_equals': url.count('='),
            'num_underscores': url.count('_'),
            'num_percent': url.count('%'),
            'num_slash': url.count('/'),
            
            # Structural Features
            'has_ip_in_domain': 1 if re.match(r'^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$', parsed.netloc) else 0,
            'is_https': 1 if parsed.scheme == 'https' else 0,
            'num_subdomains': len(subdomain.split('.')) if subdomain else 0,
            
            # Security / Suspicion Indicators
            'has_suspicious_tld': 1 if f".{tld}" in self.suspicious_tlds else 0,
            'entropy': self.calculate_entropy(url),
            'num_digits': sum(c.isdigit() for c in url),
            'digit_ratio': sum(c.isdigit() for c in url) / len(url) if len(url) > 0 else 0,
        }
        
        # Keyword based features
        words_in_url = re.split(r'\W+', url.lower())
        features['suspicious_word_count'] = sum(1 for word in words_in_url if word in self.suspicious_words)
        
        # Typosquatting Check: Look for numbers substituting letters in popular brands (e.g. g00gle)
        features['has_typosquatting'] = 0
        normalized_domain = domain.lower().replace('0', 'o').replace('1', 'l').replace('3', 'e').replace('4', 'a').replace('5', 's').replace('8', 'b')
        for brand in self.popular_brands:
            if brand in normalized_domain and brand != domain.lower():
                features['has_typosquatting'] = 1
                break

        # Homoglyph / Unicode Attack Detection
        # Maps confusable Unicode characters to their Latin equivalents
        homoglyph_map = {
            '\u0430': 'a', '\u0435': 'e', '\u043e': 'o', '\u0440': 'p', '\u0441': 'c',
            '\u0443': 'y', '\u0445': 'x', '\u0456': 'i', '\u0455': 's', '\u0458': 'j',
            '\u04bb': 'h', '\u043d': 'n', '\u0442': 't', '\u043c': 'm',
            '\u0413': 'r', '\u0432': 'b', '\u043a': 'k',
            '\u00e0': 'a', '\u00e1': 'a', '\u00e9': 'e', '\u00f2': 'o', '\u00f3': 'o',
            '\u0131': 'i',  # Turkish dotless i
        }
        features['has_homoglyph'] = 0
        # Check if any character in the domain is a confusable
        for char in parsed.netloc:
            if char in homoglyph_map:
                features['has_homoglyph'] = 1
                break
                
        # Shortener check (basic heuristic)
        shorteners = ['bit.ly', 'goo.gl', 't.co', 'tinyurl', 'is.gd', 'cli.gs', 'yfrog']
        features['is_shortened'] = 1 if any(short in parsed.netloc.lower() for short in shorteners) else 0

        return features

    def extract_batch(self, urls: list[str]) -> pd.DataFrame:
        """Extracts features for a list of URLs and returns a DataFrame."""
        return pd.DataFrame([self.extract_features(url) for url in urls])

# Quick manual test
if __name__ == "__main__":
    extractor = URLFeatureExtractor()
    print("Normal:", extractor.extract_features("https://www.google.com"))
    print("Phishing:", extractor.extract_features("http://secure-update.paypal.com.tk/login.php?client=123"))
