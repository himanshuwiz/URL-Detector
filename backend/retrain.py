"""
Retrain Script — Uses the merged collected dataset to produce better models.
Run: python retrain.py
"""

import os
import pickle
import time
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import DataLoader, TensorDataset
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report, roc_auc_score
import pandas as pd
import numpy as np

import sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from ml.features import URLFeatureExtractor
from ml.models import CharacterCNN

DATA_PATH = os.path.join(os.path.dirname(__file__), "data", "collected", "merged_urls.csv")
MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")

# Features that are NOT used in RF training (added post-training as heuristic overrides)
POST_TRAINING_FEATURES = {'has_typosquatting', 'has_homoglyph'}


def load_data():
    print("📂 Loading merged dataset...")
    df = pd.read_csv(DATA_PATH)
    print(f"  Total rows: {len(df):,}")
    print(f"  Benign: {len(df[df['label']=='benign']):,}")
    print(f"  Phishing: {len(df[df['label']=='phishing']):,}")

    # Convert label to binary
    df['is_phishing'] = (df['label'] == 'phishing').astype(int)

    # Balance the dataset (undersample the majority class)
    benign = df[df['is_phishing'] == 0]
    phishing = df[df['is_phishing'] == 1]
    min_count = min(len(benign), len(phishing))
    max_samples = min(min_count, 30000)  # Cap each class at 30K for training speed

    print(f"\n  Balancing: {max_samples:,} per class ({max_samples*2:,} total)")
    df_balanced = pd.concat([
        benign.sample(n=max_samples, random_state=42),
        phishing.sample(n=max_samples, random_state=42)
    ]).sample(frac=1, random_state=42).reset_index(drop=True)

    return df_balanced


def train_random_forest(df, extractor):
    print("\n" + "=" * 60)
    print("🌲 TRAINING RANDOM FOREST (Lexical Features)")
    print("=" * 60)

    urls = df['url'].tolist()
    labels = df['is_phishing'].values

    print(f"  Extracting features from {len(urls):,} URLs...")
    start = time.time()

    # Extract in batches to show progress
    batch_size = 5000
    all_features = []
    for i in range(0, len(urls), batch_size):
        batch = urls[i:i+batch_size]
        feats = extractor.extract_batch(batch)
        all_features.append(feats)
        done = min(i + batch_size, len(urls))
        elapsed = time.time() - start
        rate = done / elapsed if elapsed > 0 else 0
        print(f"    [{done:,}/{len(urls):,}] ({rate:.0f} URLs/sec)")

    features_df = pd.concat(all_features, ignore_index=True)

    # Drop post-training features (they'll be used as heuristic overrides only)
    for col in POST_TRAINING_FEATURES:
        if col in features_df.columns:
            features_df = features_df.drop(columns=[col])

    X = features_df.values
    y = labels

    print(f"\n  Features shape: {X.shape}")
    print(f"  Feature extraction took: {time.time()-start:.1f}s")

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    print("\n  Training Random Forest (200 trees)...")
    rf = RandomForestClassifier(
        n_estimators=200,
        max_depth=20,
        min_samples_split=5,
        min_samples_leaf=2,
        random_state=42,
        n_jobs=-1
    )
    rf.fit(X_train_scaled, y_train)

    preds = rf.predict(X_test_scaled)
    probs = rf.predict_proba(X_test_scaled)[:, 1]
    acc = accuracy_score(y_test, preds)
    auc = roc_auc_score(y_test, probs)

    print(f"\n  ✅ Random Forest Results:")
    print(f"     Accuracy: {acc:.4f}")
    print(f"     AUC-ROC:  {auc:.4f}")
    print(classification_report(y_test, preds, target_names=['Benign', 'Phishing']))

    # Feature importance
    feature_names = features_df.columns.tolist()
    importances = rf.feature_importances_
    top_features = sorted(zip(feature_names, importances), key=lambda x: x[1], reverse=True)[:10]
    print("  Top 10 Features:")
    for name, imp in top_features:
        print(f"    {name:30s} {imp:.4f}")

    os.makedirs(MODEL_DIR, exist_ok=True)
    with open(os.path.join(MODEL_DIR, 'rf_model.pkl'), 'wb') as f:
        pickle.dump(rf, f)
    with open(os.path.join(MODEL_DIR, 'rf_scaler.pkl'), 'wb') as f:
        pickle.dump(scaler, f)
    print(f"\n  💾 Saved RF model to {MODEL_DIR}")

    return acc, auc


def url_to_tensor(url, max_len=200):
    indices = [ord(c) % 100 for c in url][:max_len]
    if len(indices) < max_len:
        indices += [0] * (max_len - len(indices))
    return indices


def train_cnn(df, epochs=10, batch_size=128):
    print("\n" + "=" * 60)
    print("🧠 TRAINING CHARACTER-LEVEL CNN")
    print("=" * 60)

    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    print(f"  Device: {device}")

    urls = df['url'].tolist()
    labels = df['is_phishing'].values

    print(f"  Encoding {len(urls):,} URLs as character tensors...")
    X = np.array([url_to_tensor(u) for u in urls])
    y = np.array(labels, dtype=np.float32)

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    train_dataset = TensorDataset(torch.tensor(X_train, dtype=torch.long), torch.tensor(y_train).unsqueeze(1))
    test_dataset = TensorDataset(torch.tensor(X_test, dtype=torch.long), torch.tensor(y_test).unsqueeze(1))

    train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True, num_workers=0)
    test_loader = DataLoader(test_dataset, batch_size=batch_size, num_workers=0)

    model = CharacterCNN(vocab_size=100, embed_dim=32, num_classes=1).to(device)
    criterion = nn.BCELoss()
    optimizer = optim.Adam(model.parameters(), lr=0.001)
    scheduler = optim.lr_scheduler.StepLR(optimizer, step_size=5, gamma=0.5)

    best_acc = 0
    print(f"\n  Training for {epochs} epochs...")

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

        scheduler.step()

        # Evaluate
        model.eval()
        correct = 0
        total = 0
        all_probs = []
        all_labels = []
        with torch.no_grad():
            for batch_X, batch_y in test_loader:
                batch_X, batch_y = batch_X.to(device), batch_y.to(device)
                outputs = model(batch_X)
                predicted = (outputs >= 0.5).float()
                total += batch_y.size(0)
                correct += (predicted == batch_y).sum().item()
                all_probs.extend(outputs.cpu().numpy().flatten())
                all_labels.extend(batch_y.cpu().numpy().flatten())

        acc = correct / total
        auc = roc_auc_score(all_labels, all_probs)
        lr = optimizer.param_groups[0]['lr']
        print(f"    Epoch [{epoch+1}/{epochs}] Loss: {total_loss/len(train_loader):.4f} | Acc: {acc:.4f} | AUC: {auc:.4f} | LR: {lr:.6f}")

        if acc > best_acc:
            best_acc = acc
            torch.save(model.state_dict(), os.path.join(MODEL_DIR, 'cnn_model.pth'))

    print(f"\n  ✅ CNN Results:")
    print(f"     Best Accuracy: {best_acc:.4f}")
    print(f"     Final AUC-ROC: {auc:.4f}")
    print(f"  💾 Saved best CNN model to {MODEL_DIR}")

    return best_acc, auc


if __name__ == "__main__":
    print("🔬 URL Phishing Detector — Model Retraining")
    print("=" * 60)
    start_time = time.time()

    df = load_data()

    extractor = URLFeatureExtractor()
    rf_acc, rf_auc = train_random_forest(df, extractor)
    cnn_acc, cnn_auc = train_cnn(df)

    total_time = time.time() - start_time

    print("\n" + "=" * 60)
    print("📊 TRAINING SUMMARY")
    print("=" * 60)
    print(f"  Random Forest:  Acc={rf_acc:.4f}  AUC={rf_auc:.4f}")
    print(f"  CNN:            Acc={cnn_acc:.4f}  AUC={cnn_auc:.4f}")
    print(f"  Total time:     {total_time:.1f}s ({total_time/60:.1f} min)")
    print(f"  Dataset size:   {len(df):,} URLs")
    print("=" * 60)
    print("\n✅ Retraining complete! Restart the backend to use the new models.")
