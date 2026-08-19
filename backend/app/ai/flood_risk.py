import os
import pickle
import numpy as np
from sklearn.ensemble import RandomForestClassifier

# Path to cache the trained model
MODEL_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(MODEL_DIR, "flood_risk_model.pkl")

# Labels mapping
RISK_LEVELS = {0: "LOW", 1: "MEDIUM", 2: "HIGH"}

def generate_synthetic_data(n_samples=2500):
    """Generates synthetic flood risk data based on physical parameters with added noise."""
    np.random.seed(42)
    
    # 1. Generate features
    # Rainfall (mm in 24 hours): 0 to 400 mm
    rainfall = np.random.uniform(0, 400, n_samples)
    # River Level (meters): 0 to 15 meters
    river_level = np.random.uniform(0, 15, n_samples)
    # Temperature (Celsius): 10 to 45 °C
    temperature = np.random.uniform(10, 45, n_samples)
    # Humidity (%): 20 to 100%
    humidity = np.random.uniform(20, 100, n_samples)
    # Historical Flood (0 or 1)
    historical_flood = np.random.binomial(1, 0.35, n_samples)
    
    # 2. Determine target class (0=LOW, 1=MEDIUM, 2=HIGH)
    # We formulate a Flood Susceptibility Score between 0 and 10.5
    rain_score = (rainfall / 400) * 4.0
    river_score = (river_level / 15) * 3.0
    hist_score = historical_flood * 2.0
    humidity_score = (humidity / 100) * 1.0
    temp_score = (temperature / 45) * 0.5
    
    base_score = rain_score + river_score + hist_score + humidity_score + temp_score
    # Add random noise
    noise = np.random.normal(0, 0.4, n_samples)
    final_score = base_score + noise
    
    # Classify based on thresholds
    labels = np.zeros(n_samples, dtype=int)
    # Thresholds: score < 4.5 -> LOW (0), 4.5 <= score < 7.0 -> MEDIUM (1), score >= 7.0 -> HIGH (2)
    labels[final_score >= 4.5] = 1
    labels[final_score >= 7.0] = 2
    
    # Stack features into X matrix
    X = np.column_stack((rainfall, river_level, temperature, humidity, historical_flood))
    return X, labels

def train_and_save_model():
    """Trains a Random Forest model on synthetic data and saves it."""
    print("Generating flood risk training dataset...")
    X, y = generate_synthetic_data()
    
    print("Training Scikit-Learn Random Forest Classifier...")
    model = RandomForestClassifier(n_estimators=100, max_depth=8, random_state=42)
    model.fit(X, y)
    
    # Save the model
    with open(MODEL_PATH, "wb") as f:
        pickle.dump(model, f)
    print(f"Model saved to {MODEL_PATH}")
    return model

def load_model():
    """Loads the trained model from disk, training it if it doesn't exist or fails."""
    try:
        if not os.path.exists(MODEL_PATH):
            return train_and_save_model()
        with open(MODEL_PATH, "rb") as f:
            model = pickle.load(f)
        # Verify feature count (must be 5)
        if hasattr(model, "n_features_in_") and model.n_features_in_ != 5:
            print("Cached model has incorrect feature count. Retraining...")
            return train_and_save_model()
        return model
    except Exception as e:
        print(f"Error loading model: {e}. Retraining...")
        return train_and_save_model()

# Initialize the model on import
_model = load_model()

def predict_flood_risk(
    rainfall: float,
    river_level: float,
    temperature: float,
    humidity: float,
    historical_flood: int
) -> dict:
    """
    Predicts the flood risk level based on inputs.
    Returns a dict with risk_level (LOW, MEDIUM, HIGH) and probabilities.
    """
    global _model
    if _model is None:
        _model = load_model()
        
    features = np.array([[rainfall, river_level, temperature, humidity, historical_flood]])
    
    # Get predictions
    risk_class = int(_model.predict(features)[0])
    probabilities = _model.predict_proba(features)[0]
    
    risk_level = RISK_LEVELS.get(risk_class, "LOW")
    confidence = float(probabilities[risk_class])
    
    prob_dict = {RISK_LEVELS[i]: float(prob) for i, prob in enumerate(probabilities)}
    
    return {
        "risk_level": risk_level,
        "confidence": confidence,
        "probabilities": prob_dict
      }
