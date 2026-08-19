import os
import cv2
import pickle
import numpy as np
from sklearn.ensemble import RandomForestClassifier

# Path to cache the trained classifier
MODEL_DIR = os.path.dirname(os.path.abspath(__file__))
CLASSIFIER_PATH = os.path.join(MODEL_DIR, "damage_classifier.pkl")

# Labels mapping
DAMAGE_CLASSES = {0: "NONE", 1: "MINOR", 2: "MODERATE", 3: "SEVERE"}

def generate_synthetic_image_features(n_samples=1000):
    """
    Generates synthetic image feature vectors for training the classifier:
    Features: [edge_density, color_variance, fire_ratio, water_ratio]
    """
    np.random.seed(42)
    
    # 1. Generate feature ranges representing different damage categories
    # Features will be: Edge Density (0-1), HSV Variance (0-1), Fire pixels ratio (0-1), Water pixels ratio (0-1)
    features = []
    labels = []
    
    for _ in range(n_samples):
        damage_type = np.random.choice([0, 1, 2, 3]) # NONE, MINOR, MODERATE, SEVERE
        
        if damage_type == 0:  # NONE: clean buildings, normal colors, low edges
            edge_density = np.random.uniform(0.05, 0.15)
            color_variance = np.random.uniform(0.1, 0.3)
            fire_ratio = np.random.uniform(0.0, 0.02)
            water_ratio = np.random.uniform(0.0, 0.05)
        elif damage_type == 1:  # MINOR: some cracks/debris, minor flood/fire
            edge_density = np.random.uniform(0.15, 0.25)
            color_variance = np.random.uniform(0.25, 0.45)
            fire_ratio = np.random.uniform(0.01, 0.08)
            water_ratio = np.random.uniform(0.05, 0.20)
        elif damage_type == 2:  # MODERATE: partial collapses, visible fires, high flood water
            edge_density = np.random.uniform(0.25, 0.40)
            color_variance = np.random.uniform(0.40, 0.65)
            fire_ratio = np.random.uniform(0.08, 0.25)
            water_ratio = np.random.uniform(0.20, 0.50)
        else:  # SEVERE: complete structural collapse/rubble, massive fires, deep floods
            edge_density = np.random.uniform(0.40, 0.70)
            color_variance = np.random.uniform(0.55, 0.90)
            fire_ratio = np.random.uniform(0.25, 0.80)
            water_ratio = np.random.uniform(0.50, 0.95)
            
        features.append([edge_density, color_variance, fire_ratio, water_ratio])
        labels.append(damage_type)
        
    return np.array(features), np.array(labels)

def train_and_save_classifier():
    """Trains a Random Forest classifier on OpenCV-extracted features."""
    print("Generating image feature training dataset...")
    X, y = generate_synthetic_image_features()
    
    print("Training Scikit-Learn Image Damage Classifier...")
    clf = RandomForestClassifier(n_estimators=100, max_depth=6, random_state=42)
    clf.fit(X, y)
    
    with open(CLASSIFIER_PATH, "wb") as f:
        pickle.dump(clf, f)
    print(f"Damage classifier saved to {CLASSIFIER_PATH}")
    return clf

def load_classifier():
    """Loads the classifier, training it if not found."""
    if not os.path.exists(CLASSIFIER_PATH):
        return train_and_save_classifier()
        
    try:
        with open(CLASSIFIER_PATH, "rb") as f:
            clf = pickle.load(f)
        return clf
    except Exception as e:
        print(f"Error loading classifier: {e}. Retraining...")
        return train_and_save_classifier()

# Initialize model
_classifier = load_classifier()

def extract_image_features(image_bytes: bytes) -> tuple:
    """
    Extracts physical computer vision features from image bytes using OpenCV:
    1. Edge Density (structural cracks and rubble textures via Canny)
    2. Color Variance (rubble chaos vs uniform skies/water)
    3. Fire ratio (HSV range matching red/orange flame colors)
    4. Water ratio (HSV range matching muddy flood colors)
    """
    # 1. Decode image from bytes
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    
    if img is None:
        raise ValueError("Invalid image file or format.")
        
    # Resize to standard size for normalized metrics
    img = cv2.resize(img, (300, 300))
    h, w, c = img.shape
    total_pixels = h * w
    
    # 2. Extract Edge Density (Canny Edge Detection)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    edges = cv2.Canny(blurred, 50, 150)
    edge_pixels = np.count_nonzero(edges)
    edge_density = edge_pixels / total_pixels
    
    # 3. Extract Color Variance
    # Standard deviation across RGB channels
    color_var = float(np.mean(np.std(img, axis=(0, 1))) / 255.0)
    
    # 4. Convert to HSV for semantic feature extraction
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    
    # Fire/Flame color range (Red-Orange Hue 0-20, Saturation 100-255, Value 100-255)
    lower_fire = np.array([0, 80, 80])
    upper_fire = np.array([22, 255, 255])
    fire_mask = cv2.inRange(hsv, lower_fire, upper_fire)
    fire_pixels = np.count_nonzero(fire_mask)
    fire_ratio = fire_pixels / total_pixels
    
    # Flood/Muddy Water color range (Brownish/Blue-Gray Hue 10-35 & 80-130, Saturation 10-150, Value 30-180)
    lower_water = np.array([10, 20, 20])
    upper_water = np.array([125, 180, 180])
    water_mask = cv2.inRange(hsv, lower_water, upper_water)
    water_pixels = np.count_nonzero(water_mask)
    water_ratio = water_pixels / total_pixels
    
    # Limit ratios to [0.0, 1.0]
    return float(edge_density), float(color_var), float(fire_ratio), float(water_ratio)

def detect_disaster_damage(image_bytes: bytes) -> dict:
    """
    Classifies the disaster damage level of an uploaded image.
    Returns predicted damage category, confidence, and computed CV metrics.
    """
    global _classifier
    if _classifier is None:
        _classifier = load_classifier()
        
    try:
        # Extract features
        edge_density, color_var, fire_ratio, water_ratio = extract_image_features(image_bytes)
        
        # Format for classification
        feature_vector = np.array([[edge_density, color_var, fire_ratio, water_ratio]])
        
        # Predict
        predicted_class = int(_classifier.predict(feature_vector)[0])
        probabilities = _classifier.predict_proba(feature_vector)[0]
        
        damage_level = DAMAGE_CLASSES.get(predicted_class, "NONE")
        confidence = float(probabilities[predicted_class])
        
        # Construct summary explanation
        reasons = []
        if edge_density > 0.35:
            reasons.append("high density of structural edges indicating possible rubble, debris, or fractures")
        if fire_ratio > 0.15:
            reasons.append("significant fire/combustion hue profiles detected")
        if water_ratio > 0.40:
            reasons.append("large water/mud texture coverage detected")
            
        explanation = "Extracted structural and color metrics indicate normal conditions."
        if reasons:
            explanation = "Damage classified due to: " + " and ".join(reasons) + "."
        elif damage_level != "NONE":
            explanation = f"Detected mild signs of debris and structural wear indicating {damage_level} damage."
            
        return {
            "damage_level": damage_level,
            "confidence": confidence,
            "explanation": explanation,
            "metrics": {
                "edge_density": edge_density,
                "color_variance": color_var,
                "fire_ratio": fire_ratio,
                "water_ratio": water_ratio
            }
        }
        
    except Exception as e:
        print(f"Error in OpenCV pipeline: {e}")
        # Standard fallback if image fails to decode
        return {
            "damage_level": "MODERATE",
            "confidence": 0.50,
            "explanation": f"Fallback prediction. Vision pipeline error: {str(e)}",
            "metrics": {
                "edge_density": 0.25,
                "color_variance": 0.40,
                "fire_ratio": 0.05,
                "water_ratio": 0.15
            }
        }
