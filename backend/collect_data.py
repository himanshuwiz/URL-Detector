"""
Data Collection Script
Downloads and merges phishing URL datasets from multiple sources.
Run: python collect_data.py
"""

import os
import csv
import json
import time
import urllib.request
import zipfile
import io
import pandas as pd
from pathlib import Path

DATA_DIR = Path(__file__).parent / "data" / "collected"
DATA_DIR.mkdir(parents=True, exist_ok=True)

MERGED_OUTPUT = DATA_DIR / "merged_urls.csv"

total_collected = 0


def log(msg):
    print(f"  → {msg}")


def download_file(url, dest, desc=""):
    """Download a file with progress indication."""
    print(f"\n📥 Downloading {desc or url}...")
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 PhishingDetector/1.0"})
        with urllib.request.urlopen(req, timeout=30) as response:
            data = response.read()
            with open(dest, "wb") as f:
                f.write(data)
        log(f"Saved to {dest} ({len(data):,} bytes)")
        return True
    except Exception as e:
        log(f"❌ Failed: {e}")
        return False


# =========================================================
# SOURCE 1: HuggingFace (pirocheto/phishing-url)
# =========================================================
def collect_huggingface():
    global total_collected
    print("\n" + "=" * 60)
    print("📦 SOURCE 1: HuggingFace — pirocheto/phishing-url")
    print("=" * 60)

    try:
        from datasets import load_dataset
        ds = load_dataset("pirocheto/phishing-url", split="train")
        df = ds.to_pandas()

        # Standardize columns
        if "url" in df.columns and "label" in df.columns:
            df = df[["url", "label"]].copy()
            df["label"] = df["label"].map({0: "benign", 1: "phishing"}).fillna("unknown")
        elif "URL" in df.columns:
            df = df.rename(columns={"URL": "url"})

        df["source"] = "huggingface"
        out = DATA_DIR / "huggingface_urls.csv"
        df.to_csv(out, index=False)
        log(f"✅ Collected {len(df):,} URLs")
        total_collected += len(df)
        return df
    except Exception as e:
        log(f"❌ Failed: {e}")
        return pd.DataFrame()


# =========================================================
# SOURCE 2: URLhaus (abuse.ch) — Malware URLs
# =========================================================
def collect_urlhaus():
    global total_collected
    print("\n" + "=" * 60)
    print("📦 SOURCE 2: URLhaus (abuse.ch) — Malware URLs")
    print("=" * 60)

    url = "https://urlhaus.abuse.ch/downloads/csv_recent/"
    dest = DATA_DIR / "urlhaus_recent.csv"

    if not download_file(url, dest, "URLhaus recent CSV"):
        return pd.DataFrame()

    try:
        # URLhaus CSV has comment lines starting with #
        rows = []
        with open(dest, "r", encoding="utf-8", errors="ignore") as f:
            for line in f:
                if line.startswith("#") or not line.strip():
                    continue
                parts = line.strip().split('","')
                if len(parts) >= 3:
                    url_val = parts[2].strip('"')
                    if url_val.startswith("http"):
                        rows.append({"url": url_val, "label": "malicious", "source": "urlhaus"})

        df = pd.DataFrame(rows)
        df.to_csv(DATA_DIR / "urlhaus_urls.csv", index=False)
        log(f"✅ Collected {len(df):,} malicious URLs")
        total_collected += len(df)
        return df
    except Exception as e:
        log(f"❌ Parse error: {e}")
        return pd.DataFrame()


# =========================================================
# SOURCE 3: OpenPhish — Community Phishing Feed
# =========================================================
def collect_openphish():
    global total_collected
    print("\n" + "=" * 60)
    print("📦 SOURCE 3: OpenPhish — Community Phishing Feed")
    print("=" * 60)

    url = "https://openphish.com/feed.txt"
    dest = DATA_DIR / "openphish_feed.txt"

    if not download_file(url, dest, "OpenPhish feed"):
        return pd.DataFrame()

    try:
        with open(dest, "r", encoding="utf-8") as f:
            urls = [line.strip() for line in f if line.strip().startswith("http")]

        df = pd.DataFrame({"url": urls, "label": "phishing", "source": "openphish"})
        df.to_csv(DATA_DIR / "openphish_urls.csv", index=False)
        log(f"✅ Collected {len(df):,} phishing URLs")
        total_collected += len(df)
        return df
    except Exception as e:
        log(f"❌ Parse error: {e}")
        return pd.DataFrame()


# =========================================================
# SOURCE 4: PhishTank — Verified Phishing URLs
# =========================================================
def collect_phishtank():
    global total_collected
    print("\n" + "=" * 60)
    print("📦 SOURCE 4: PhishTank — Verified Phishing URLs")
    print("=" * 60)

    # PhishTank provides a free downloadable database (JSON)
    url = "http://data.phishtank.com/data/online-valid.json"
    dest = DATA_DIR / "phishtank.json"

    if not download_file(url, dest, "PhishTank verified database"):
        # Try CSV format as fallback
        url = "http://data.phishtank.com/data/online-valid.csv"
        dest = DATA_DIR / "phishtank.csv"
        if not download_file(url, dest, "PhishTank CSV"):
            log("⚠️ PhishTank may require registration. Skipping...")
            return pd.DataFrame()

    try:
        if str(dest).endswith(".json"):
            with open(dest, "r", encoding="utf-8") as f:
                data = json.load(f)
            urls = [entry["url"] for entry in data if "url" in entry]
        else:
            df_raw = pd.read_csv(dest)
            urls = df_raw["url"].tolist() if "url" in df_raw.columns else []

        df = pd.DataFrame({"url": urls, "label": "phishing", "source": "phishtank"})
        df.to_csv(DATA_DIR / "phishtank_urls.csv", index=False)
        log(f"✅ Collected {len(df):,} verified phishing URLs")
        total_collected += len(df)
        return df
    except Exception as e:
        log(f"❌ Parse error: {e}")
        return pd.DataFrame()


# =========================================================
# SOURCE 5: Benign URLs (Cisco Umbrella Top 1M)
# =========================================================
def collect_benign_urls():
    global total_collected
    print("\n" + "=" * 60)
    print("📦 SOURCE 5: Cisco Umbrella — Top Benign Domains")
    print("=" * 60)

    url = "http://s3-us-west-1.amazonaws.com/umbrella-static/top-1m.csv.zip"
    dest = DATA_DIR / "umbrella_top1m.csv.zip"

    if not download_file(url, dest, "Cisco Umbrella Top 1M"):
        # Fallback: generate from common safe domains
        log("Using fallback list of common safe domains")
        safe_domains = [
            "google.com", "youtube.com", "facebook.com", "amazon.com", "wikipedia.org",
            "twitter.com", "instagram.com", "linkedin.com", "reddit.com", "netflix.com",
            "microsoft.com", "apple.com", "github.com", "stackoverflow.com", "zoom.us",
            "dropbox.com", "spotify.com", "twitch.tv", "pinterest.com", "whatsapp.com",
        ]
        urls = [f"https://www.{d}" for d in safe_domains]
        df = pd.DataFrame({"url": urls, "label": "benign", "source": "fallback"})
        df.to_csv(DATA_DIR / "benign_urls.csv", index=False)
        log(f"✅ Collected {len(df):,} benign URLs (fallback)")
        total_collected += len(df)
        return df

    try:
        with zipfile.ZipFile(dest, "r") as z:
            with z.open(z.namelist()[0]) as f:
                reader = csv.reader(io.TextIOWrapper(f))
                domains = []
                for i, row in enumerate(reader):
                    if i >= 50000:  # Take top 50K
                        break
                    if len(row) >= 2:
                        domains.append(f"https://www.{row[1]}")

        df = pd.DataFrame({"url": domains, "label": "benign", "source": "umbrella"})
        df.to_csv(DATA_DIR / "benign_urls.csv", index=False)
        log(f"✅ Collected {len(df):,} benign URLs")
        total_collected += len(df)
        return df
    except Exception as e:
        log(f"❌ Parse error: {e}")
        return pd.DataFrame()


# =========================================================
# SOURCE 6: Kaggle (manual download instructions)
# =========================================================
def kaggle_instructions():
    print("\n" + "=" * 60)
    print("📦 SOURCE 6: Kaggle — Manual Download Required")
    print("=" * 60)
    print("""
    Kaggle datasets require authentication. Please download manually:
    
    1. Malicious URLs (651K URLs):
       https://www.kaggle.com/datasets/sid321axn/malicious-urls-dataset
       → Download 'malicious_phish.csv' → place in: backend/data/collected/
    
    2. Phishing Site URLs (550K URLs):
       https://www.kaggle.com/datasets/taruntiwarihp/phishing-site-urls
       → Download 'phishing_site_urls.csv' → place in: backend/data/collected/
    
    After downloading, run this script again to merge them with other data.
    """)

    # Check if Kaggle files already exist
    kaggle_files = [
        ("malicious_phish.csv", "url", {"benign": "benign", "phishing": "phishing", "defacement": "malicious", "malware": "malicious"}),
        ("phishing_site_urls.csv", "URL", {"good": "benign", "bad": "phishing"}),
    ]

    dfs = []
    for filename, url_col, label_map in kaggle_files:
        filepath = DATA_DIR / filename
        if filepath.exists():
            try:
                df = pd.read_csv(filepath)
                col_names = df.columns.tolist()

                # Find URL column
                url_column = None
                for c in col_names:
                    if c.lower() in ["url", "urls"]:
                        url_column = c
                        break
                if not url_column:
                    url_column = col_names[0]

                # Find label column
                label_column = None
                for c in col_names:
                    if c.lower() in ["label", "type", "class", "result"]:
                        label_column = c
                        break
                if not label_column and len(col_names) > 1:
                    label_column = col_names[1]

                if url_column and label_column:
                    df = df[[url_column, label_column]].rename(columns={url_column: "url", label_column: "label"})
                    df["label"] = df["label"].str.lower().map(label_map).fillna("unknown")
                    df["source"] = f"kaggle_{filename}"
                    dfs.append(df)
                    log(f"✅ Found & loaded {filename}: {len(df):,} URLs")
            except Exception as e:
                log(f"❌ Error loading {filename}: {e}")
        else:
            log(f"⏳ {filename} not found — download from Kaggle and place here")

    if dfs:
        return pd.concat(dfs, ignore_index=True)
    return pd.DataFrame()


# =========================================================
# MERGE ALL DATASETS
# =========================================================
def merge_all(dataframes):
    print("\n" + "=" * 60)
    print("🔀 MERGING ALL DATASETS")
    print("=" * 60)

    # Filter out empty DataFrames
    dfs = [df for df in dataframes if not df.empty]
    if not dfs:
        log("❌ No data collected!")
        return

    merged = pd.concat(dfs, ignore_index=True)

    # Clean up
    merged = merged.dropna(subset=["url"])
    merged = merged[merged["url"].str.len() > 5]
    merged = merged.drop_duplicates(subset=["url"], keep="first")

    # Standardize labels
    label_map = {
        "benign": "benign",
        "legitimate": "benign",
        "safe": "benign",
        "good": "benign",
        "0": "benign",
        "phishing": "phishing",
        "malicious": "phishing",
        "malware": "phishing",
        "defacement": "phishing",
        "bad": "phishing",
        "1": "phishing",
    }
    merged["label"] = merged["label"].str.lower().map(label_map).fillna("unknown")
    merged = merged[merged["label"] != "unknown"]

    # Save
    merged.to_csv(MERGED_OUTPUT, index=False)

    # Stats
    print(f"\n{'=' * 60}")
    print(f"📊 COLLECTION SUMMARY")
    print(f"{'=' * 60}")
    print(f"  Total URLs:    {len(merged):>10,}")
    print(f"  Benign:        {len(merged[merged['label'] == 'benign']):>10,}")
    print(f"  Phishing:      {len(merged[merged['label'] == 'phishing']):>10,}")
    print(f"  Sources:       {merged['source'].nunique():>10}")
    print(f"\n  Sources breakdown:")
    for source, count in merged["source"].value_counts().items():
        print(f"    • {source}: {count:,}")
    print(f"\n  📁 Saved to: {MERGED_OUTPUT}")
    print(f"{'=' * 60}")

    return merged


# =========================================================
# MAIN
# =========================================================
if __name__ == "__main__":
    print("🔬 URL Phishing Detector — Data Collection Script")
    print("=" * 60)
    print("Collecting data from all available sources...\n")

    dataframes = []

    # 1. HuggingFace
    dataframes.append(collect_huggingface())

    # 2. URLhaus
    dataframes.append(collect_urlhaus())

    # 3. OpenPhish
    dataframes.append(collect_openphish())

    # 4. PhishTank
    dataframes.append(collect_phishtank())

    # 5. Benign URLs (Cisco Umbrella)
    dataframes.append(collect_benign_urls())

    # 6. Kaggle (check for manual downloads)
    dataframes.append(kaggle_instructions())

    # Merge everything
    merge_all(dataframes)

    print("\n✅ Data collection complete!")
    print("Next step: Run 'python retrain.py' to retrain models on the merged dataset.")
