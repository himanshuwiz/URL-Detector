import pandas as pd
from datasets import load_dataset
import os

def load_phishing_dataset(cache_dir='./data'):
    """
    Downloads and prepares a phishing URL dataset from Hugging Face.
    We use a readily available dataset (e.g., 'ealvaradob/phishing-dataset') 
    which contains 'url' and 'status' (phishing/legitimate).
    """
    os.makedirs(cache_dir, exist_ok=True)
    csv_path = os.path.join(cache_dir, 'phishing_dataset.csv')
    
    if os.path.exists(csv_path):
        print(f"Loading dataset from local cache: {csv_path}")
        df = pd.read_csv(csv_path)
    else:
        print("Downloading dataset from Hugging Face...")
        # Using a dataset that consolidates PhishTank and benign URLs
        # "pirocheto/phishing-url" has 'url' and 'status' (legitimate/phishing)
        # We will use 'ealvaradob/phishing-dataset' or similar. 
        # Let's use 'pirocheto/phishing-url' as it's common and small enough.
        dataset = load_dataset("pirocheto/phishing-url", split="train")
        df = dataset.to_pandas()
        
        # Keep only necessary columns and rename
        # Assuming the dataset has 'url' and 'status'
        if 'status' in df.columns:
            # Map legitimate to safe, phishing to malicious
            df['label'] = df['status'].apply(lambda x: 'malicious' if str(x).lower() == 'phishing' else 'safe')
            df['is_phishing'] = (df['label'] == 'malicious').astype(int)
        elif 'label' in df.columns:
            # If it comes as numeric label 0/1 (1 usually phishing)
            df['is_phishing'] = df['label'].astype(int)
            df['label'] = df['is_phishing'].apply(lambda x: 'malicious' if x == 1 else 'safe')
        
        # Drop duplicates and NaNs
        df = df.dropna(subset=['url'])
        df = df.drop_duplicates(subset=['url'])
        
        print(f"Dataset downloaded. Total samples: {len(df)}")
        print(df['label'].value_counts())
        
        # Save to local cache
        df.to_csv(csv_path, index=False)
        
    return df

if __name__ == "__main__":
    df = load_phishing_dataset()
    print(df.head())
