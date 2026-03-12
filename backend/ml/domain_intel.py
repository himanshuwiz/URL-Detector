"""
Domain Intelligence Module
Gathers WHOIS, SSL, DNS, and IP geolocation data for a given domain.
"""
import ssl
import socket
import json
from datetime import datetime
from urllib.parse import urlparse
from typing import Optional

# Try importing optional dependencies
try:
    import whois
    HAS_WHOIS = True
except ImportError:
    HAS_WHOIS = False

try:
    import dns.resolver
    HAS_DNS = True
except ImportError:
    HAS_DNS = False

try:
    import httpx
    HAS_HTTPX = True
except ImportError:
    HAS_HTTPX = False


def _extract_domain(url: str) -> str:
    """Extract domain from a URL string."""
    if not url.startswith("http"):
        url = "http://" + url
    parsed = urlparse(url)
    return parsed.hostname or url


def get_whois_info(domain: str) -> dict:
    """Get WHOIS registration data for a domain."""
    if not HAS_WHOIS:
        return {"available": False, "reason": "python-whois not installed"}
    try:
        w = whois.whois(domain)
        creation = w.creation_date
        if isinstance(creation, list):
            creation = creation[0]
        expiry = w.expiration_date
        if isinstance(expiry, list):
            expiry = expiry[0]
        
        domain_age_days = None
        if creation:
            domain_age_days = (datetime.now() - creation).days

        return {
            "available": True,
            "registrar": w.registrar or "Unknown",
            "creation_date": creation.isoformat() if creation else None,
            "expiration_date": expiry.isoformat() if expiry else None,
            "domain_age_days": domain_age_days,
            "name_servers": list(w.name_servers) if w.name_servers else [],
            "org": w.org or "Private",
            "country": w.country or "Unknown",
            "is_private": bool(w.org and "privacy" in str(w.org).lower()),
            "risk_flags": []
        }
    except Exception as e:
        return {"available": False, "reason": str(e)[:200]}


def get_ssl_info(domain: str) -> dict:
    """Get SSL/TLS certificate information."""
    try:
        ctx = ssl.create_default_context()
        with ctx.wrap_socket(socket.socket(), server_hostname=domain) as s:
            s.settimeout(5)
            s.connect((domain, 443))
            cert = s.getpeercert()
        
        # Parse certificate data
        subject = dict(x[0] for x in cert.get("subject", []))
        issuer = dict(x[0] for x in cert.get("issuer", []))
        
        not_before = cert.get("notBefore", "")
        not_after = cert.get("notAfter", "")
        
        # Parse SAN (Subject Alternative Names)
        san = []
        for entry_type, entry_value in cert.get("subjectAltName", []):
            if entry_type == "DNS":
                san.append(entry_value)
        
        return {
            "available": True,
            "subject_cn": subject.get("commonName", "Unknown"),
            "issuer_org": issuer.get("organizationName", "Unknown"),
            "issuer_cn": issuer.get("commonName", "Unknown"),
            "not_before": not_before,
            "not_after": not_after,
            "san_domains": san[:10],  # Cap at 10
            "is_self_signed": subject.get("commonName") == issuer.get("commonName"),
            "version": cert.get("version", "Unknown"),
        }
    except Exception as e:
        return {"available": False, "reason": str(e)[:200]}


def get_dns_info(domain: str) -> dict:
    """Get DNS records for a domain."""
    if not HAS_DNS:
        # Fallback: just resolve the A record using socket
        try:
            ip = socket.gethostbyname(domain)
            return {
                "available": True,
                "a_records": [ip],
                "mx_records": [],
                "ns_records": [],
                "txt_records": [],
                "note": "Install dnspython for full DNS data"
            }
        except Exception:
            return {"available": False, "reason": "DNS resolution failed"}
    
    result = {
        "available": True,
        "a_records": [],
        "mx_records": [],
        "ns_records": [],
        "txt_records": []
    }
    
    try:
        answers = dns.resolver.resolve(domain, "A")
        result["a_records"] = [str(r) for r in answers]
    except Exception:
        pass
    
    try:
        answers = dns.resolver.resolve(domain, "MX")
        result["mx_records"] = [str(r.exchange).rstrip('.') for r in answers]
    except Exception:
        pass
    
    try:
        answers = dns.resolver.resolve(domain, "NS")
        result["ns_records"] = [str(r).rstrip('.') for r in answers]
    except Exception:
        pass
    
    try:
        answers = dns.resolver.resolve(domain, "TXT")
        result["txt_records"] = [str(r).strip('"') for r in answers][:5]
    except Exception:
        pass
    
    return result


def get_ip_geolocation(ip: str) -> dict:
    """Get IP geolocation data from ip-api.com (free, no key required)."""
    if not HAS_HTTPX:
        # Fallback to urllib
        try:
            import urllib.request
            url = f"http://ip-api.com/json/{ip}?fields=status,country,city,isp,org,as,query"
            with urllib.request.urlopen(url, timeout=5) as resp:
                data = json.loads(resp.read().decode())
            if data.get("status") == "success":
                return {
                    "available": True,
                    "ip": data.get("query", ip),
                    "country": data.get("country", "Unknown"),
                    "city": data.get("city", "Unknown"),
                    "isp": data.get("isp", "Unknown"),
                    "org": data.get("org", "Unknown"),
                    "asn": data.get("as", "Unknown"),
                }
            return {"available": False, "reason": "IP lookup failed"}
        except Exception as e:
            return {"available": False, "reason": str(e)[:200]}
    
    try:
        with httpx.Client(timeout=5) as client:
            r = client.get(f"http://ip-api.com/json/{ip}?fields=status,country,city,isp,org,as,query")
            data = r.json()
        if data.get("status") == "success":
            return {
                "available": True,
                "ip": data.get("query", ip),
                "country": data.get("country", "Unknown"),
                "city": data.get("city", "Unknown"),
                "isp": data.get("isp", "Unknown"),
                "org": data.get("org", "Unknown"),
                "asn": data.get("as", "Unknown"),
            }
        return {"available": False, "reason": "IP lookup failed"}
    except Exception as e:
        return {"available": False, "reason": str(e)[:200]}


def get_full_domain_intel(url: str) -> dict:
    """Aggregate all domain intelligence into a single response."""
    domain = _extract_domain(url)
    
    whois_data = get_whois_info(domain)
    ssl_data = get_ssl_info(domain)
    dns_data = get_dns_info(domain)
    
    # Get IP geolocation from DNS A record
    ip_data = {"available": False, "reason": "No IP resolved"}
    if dns_data.get("available") and dns_data.get("a_records"):
        ip_data = get_ip_geolocation(dns_data["a_records"][0])
    
    # Risk analysis based on intel
    risk_flags = []
    if whois_data.get("available"):
        age = whois_data.get("domain_age_days")
        if age is not None and age < 30:
            risk_flags.append({"flag": "Domain is very new (< 30 days)", "severity": "high"})
        elif age is not None and age < 180:
            risk_flags.append({"flag": "Domain is relatively new (< 6 months)", "severity": "medium"})
        if whois_data.get("is_private"):
            risk_flags.append({"flag": "WHOIS information is privacy-protected", "severity": "low"})
    
    if ssl_data.get("available"):
        if ssl_data.get("is_self_signed"):
            risk_flags.append({"flag": "Self-signed SSL certificate", "severity": "high"})
        issuer = ssl_data.get("issuer_org", "").lower()
        if "let's encrypt" in issuer:
            risk_flags.append({"flag": "Free SSL certificate (Let's Encrypt)", "severity": "low"})
    elif not ssl_data.get("available"):
        risk_flags.append({"flag": "No SSL certificate found", "severity": "high"})
    
    return {
        "domain": domain,
        "whois": whois_data,
        "ssl": ssl_data,
        "dns": dns_data,
        "ip_geo": ip_data,
        "risk_flags": risk_flags,
    }
