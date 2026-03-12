import os
import pickle
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import DataLoader, TensorDataset
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report
import pandas as pd
import numpy as np

# Adjust imports based on directory structure when running
try:
    from .features import URLFeatureExtractor
    from .models import CharacterCNN
    from .dataset import load_phishing_dataset
except ImportError:
    from features import URLFeatureExtractor
    from models import CharacterCNN
    from dataset import load_phishing_dataset

def train_random_forest(df, extractor, model_dir='./models'):
    print("--- Training Random Forest (Lexical Features) ---")
    
    # Extract features for all URLs
    # Limiting dataset size for speed during this demonstration
    sample_df = df.sample(n=min(10000, len(df)), random_state=42)
    urls = sample_df['url'].tolist()
    labels = sample_df['is_phishing'].values
    
    print("Extracting features...")
    # This might take a moment
    features_df = extractor.extract_batch(urls)
    X = features_df.values
    y = labels
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    
    rf = RandomForestClassifier(n_estimators=100, random_state=42, n_jobs=-1)
    rf.fit(X_train_scaled, y_train)
    
    preds = rf.predict(X_test_scaled)
    acc = accuracy_score(y_test, preds)
    print(f"Random Forest Accuracy: {acc:.4f}")
    print(classification_report(y_test, preds))
    
    os.makedirs(model_dir, exist_ok=True)
    with open(os.path.join(model_dir, 'rf_model.pkl'), 'wb') as f:
        pickle.dump(rf, f)
    with open(os.path.join(model_dir, 'rf_scaler.pkl'), 'wb') as f:
        pickle.dump(scaler, f)
    print(f"Saved RF model to {model_dir}")


def url_to_tensor(url, max_len=200):
    indices = [ord(c) % 100 for c in url][:max_len]
    if len(indices) < max_len:
        indices += [0] * (max_len - len(indices))
    return indices

def train_cnn(df, model_dir='./models', epochs=5, batch_size=64):
    print("\n--- Training Character-level CNN ---")
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    print(f"Using device: {device}")
    
    # Limit dataset size for speed
    sample_df = df.sample(n=min(20000, len(df)), random_state=42)
    urls = sample_df['url'].tolist()
    labels = sample_df['is_phishing'].values
    
    X = np.array([url_to_tensor(u) for u in urls])
    y = np.array(labels, dtype=np.float32)
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    train_dataset = TensorDataset(torch.tensor(X_train, dtype=torch.long), torch.tensor(y_train).unsqueeze(1))
    test_dataset = TensorDataset(torch.tensor(X_test, dtype=torch.long), torch.tensor(y_test).unsqueeze(1))
    
    train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True)
    test_loader = DataLoader(test_dataset, batch_size=batch_size)
    
    model = CharacterCNN(vocab_size=100, embed_dim=32, num_classes=1).to(device)
    criterion = nn.BCELoss()
    optimizer = optim.Adam(model.parameters(), lr=0.001)
    
    for epoch in range(epochs):
        model.train()
        total_loss = 0
        for batch_X, batch_y in train_loader:
            batch_X, batch_y = batch_X.to(device), batch_y.to(device)
            optimizer.zero_grad()
            outputs = model(batch_X)
            loss = criterion(outputs, batch_y)
            loss.backward()
            optimizer.step()
            total_loss += loss.item()
            
        model.eval()
        correct = 0
        total = 0
        with torch.no_grad():
            for batch_X, batch_y in test_loader:
                batch_X, batch_y = batch_X.to(device), batch_y.to(device)
                outputs = model(batch_X)
                predicted = (outputs >= 0.5).float()
                total += batch_y.size(0)
                correct += (predicted == batch_y).sum().item()
                
        print(f"Epoch [{epoch+1}/{epochs}], Loss: {total_loss/len(train_loader):.4f}, Test Acc: {correct/total:.4f}")
        
    os.makedirs(model_dir, exist_ok=True)
    torch.save(model.state_dict(), os.path.join(model_dir, 'cnn_model.pth'))
    print(f"Saved CNN model state dict to {model_dir}")


def main():
    print("Loading dataset...")
    df = load_phishing_dataset()
    extractor = URLFeatureExtractor()
    
    train_random_forest(df, extractor)
    train_cnn(df)
    
    print("\nModel training phase completed successfully.")

if __name__ == "__main__":
    main()
