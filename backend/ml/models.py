import os
import torch
import torch.nn as nn
from transformers import AutoTokenizer, AutoModelForSequenceClassification
import pickle
import numpy as np

class CharacterCNN(nn.Module):
    """
    1D CNN for Character-level URL analysis as described in the paper.
    """
    def __init__(self, vocab_size=100, embed_dim=32, num_classes=1):
        super(CharacterCNN, self).__init__()
        self.embedding = nn.Embedding(vocab_size, embed_dim)
        
        # Two 1D Conv layers (32 and 64 filters, kernel size 3)
        self.conv1 = nn.Conv1d(in_channels=embed_dim, out_channels=32, kernel_size=3, padding=1)
        self.bn1 = nn.BatchNorm1d(32)
        self.relu1 = nn.ReLU()
        
        self.conv2 = nn.Conv1d(in_channels=32, out_channels=64, kernel_size=3, padding=1)
        self.bn2 = nn.BatchNorm1d(64)
        self.relu2 = nn.ReLU()
        
        # Global Max Pooling
        self.pool = nn.AdaptiveMaxPool1d(1)
        
        # Dense Layer with Dropout
        self.fc1 = nn.Linear(64, 32)
        self.dropout = nn.Dropout(0.3)
        self.fc2 = nn.Linear(32, num_classes)
        self.sigmoid = nn.Sigmoid()

    def forward(self, x):
        # x is assumed to be shape (batch, seq_len)
        x = self.embedding(x) # shape: (batch, seq_len, embed_dim)
        x = x.transpose(1, 2) # CNN expects (batch, channels, length)
        
        x = self.relu1(self.bn1(self.conv1(x)))
        x = self.relu2(self.bn2(self.conv2(x)))
        
        x = self.pool(x).squeeze(-1) # Global pooling
        
        x = self.dropout(self.fc1(x))
        x = self.fc2(x)
        return self.sigmoid(x)


class TriModelEnsemble:
    """
    The orchestrator for the NLP (DistilBERT), CNN, and Random Forest models.
    """
    def __init__(self, device='cpu'):
        self.device = torch.device(device)
        self.is_loaded = False
        
        # Model instances (to be loaded)
        self.rf_model = None
        self.rf_scaler = None
        self.cnn_model = None
        self.vocab = None # Character to int mapping
        
        # Transformers
        self.tokenizer = None
        self.nlp_model = None
        
        # Weights as defined in the paper (approximate starting points)
        self.w_nlp = 0.35
        self.w_rf = 0.30
        self.w_cnn = 0.35

    def load_models(self, rf_path=None, cnn_path=None, vocab_path=None):
        """Loads trained weights if they exist, otherwise initializes for scratch."""
        # 1. Load HuggingFace Transformer (DistilBERT)
        # Using a small pre-trained sentiment/phishing model if available,
        # otherwise base uncased for zero-shot or fine-tuning later.
        try:
            model_name = "distilbert-base-uncased" # Base model
            self.tokenizer = AutoTokenizer.from_pretrained(model_name)
            self.nlp_model = AutoModelForSequenceClassification.from_pretrained(model_name, num_labels=2)
            self.nlp_model.to(self.device).eval()
        except Exception as e:
            print(f"Warning: Could not load transformer: {e}")

        # 2. Add loading logic for RF and CNN
        if rf_path and os.path.exists(rf_path):
            try:
                with open(rf_path, 'rb') as f:
                    self.rf_model = pickle.load(f)
                scaler_path = rf_path.replace('rf_model.pkl', 'rf_scaler.pkl')
                if os.path.exists(scaler_path):
                    with open(scaler_path, 'rb') as f:
                        self.rf_scaler = pickle.load(f)
                print("Successfully loaded Random Forest model and scaler.")
            except Exception as e:
                print(f"Failed to load RF model: {e}")

        if cnn_path and os.path.exists(cnn_path):
            try:
                self.cnn_model = CharacterCNN(vocab_size=100, embed_dim=32, num_classes=1).to(self.device)
                self.cnn_model.load_state_dict(torch.load(cnn_path, map_location=self.device, weights_only=True))
                self.cnn_model.eval()
                print("Successfully loaded CNN model weights.")
            except Exception as e:
                print(f"Failed to load CNN model: {e}")

        self.is_loaded = True
        
    def url_to_tensor(self, url, max_len=200):
        """Converts URL string to character indices for CNN."""
        # Simple ascii mapping if vocab not loaded
        indices = [ord(c) % 100 for c in url][:max_len]
        # Pad sequence
        if len(indices) < max_len:
            indices += [0] * (max_len - len(indices))
        return torch.tensor([indices], dtype=torch.long).to(self.device)

    def predict(self, url: str, features: dict, email_text: str = "") -> dict:
        """Runs the ensemble prediction given extracted features and raw text."""
        
        # --- 1. Random Forest (Lexical) ---
        p_rf = 0.5 # Default unsure
        if self.rf_model and self.rf_scaler:
            # Exclude features added after training
            post_training_features = {'has_typosquatting', 'has_homoglyph'}
            rf_features = {k: v for k, v in features.items() if k not in post_training_features}
            feat_list = [list(rf_features.values())]
            scaled_feat = self.rf_scaler.transform(feat_list)
            p_rf = self.rf_model.predict_proba(scaled_feat)[0][1]
        else:
            # Heuristic simulation if model not yet trained
            p_rf = 0.8 if features.get('has_suspicious_tld') or features.get('suspicious_word_count', 0) > 0 else 0.1

        # --- 2. CNN (Structural) ---
        p_cnn = 0.5
        if self.cnn_model:
            x_tensor = self.url_to_tensor(url)
            with torch.no_grad():
                p_cnn = self.cnn_model(x_tensor).item()
        else:
             # Heuristic simulation
            p_cnn = 0.7 if features.get('url_length', 0) > 75 else 0.2

        # --- 3. NLP (Semantic) ---
        p_nlp = 0.5
        if self.nlp_model and self.tokenizer and email_text:
            text_to_analyze = email_text if len(email_text) > 5 else url
            inputs = self.tokenizer(text_to_analyze, return_tensors="pt", truncation=True, max_length=256)
            inputs = {k: v.to(self.device) for k, v in inputs.items()}
            
            with torch.no_grad():
                outputs = self.nlp_model(**inputs)
                # Apply softmax to logits
                probs = torch.nn.functional.softmax(outputs.logits, dim=-1)
                p_nlp = probs[0][1].item() # Probability of class 1 (phishing)
        else:
             p_nlp = p_rf # Fallback to URL lexical score if no text provided

        # --- Decision Fusion Layer ---
        final_score = (self.w_nlp * p_nlp) + (self.w_rf * p_rf) + (self.w_cnn * p_cnn)
        
        # Manual Override: Strong heuristics that trump the ML probabilities
        if features.get('has_typosquatting', 0) == 1:
            final_score = max(final_score, 0.85) # Force malicious if typosquatting popular brands
        if features.get('has_homoglyph', 0) == 1:
            final_score = max(final_score, 0.90) # Force malicious for Unicode homoglyph attacks
            
        is_phishing = final_score >= 0.5
        
        return {
            "score": round(final_score, 3),
            "label": "malicious" if is_phishing else "safe",
            "breakdown": {
                "nlp_probability": round(p_nlp, 3),
                "cnn_probability": round(p_cnn, 3),
                "rf_probability": round(p_rf, 3)
            }
        }
