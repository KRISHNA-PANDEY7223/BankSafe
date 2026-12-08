"""
BankSafe ML Model Training Script
==================================
This script generates realistic synthetic loan data and trains a Random Forest
classifier to predict loan default probability.

The trained model is saved to app/services/ml_model.joblib
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report
import joblib
import os

def generate_synthetic_data(num_samples=5000):
    """
    Generate realistic synthetic loan data with known patterns.
    This simulates historical loan data from multiple banks.
    """
    np.random.seed(42)
    
    # Feature 1: Loan Amount (₹10,000 to ₹10,00,000)
    loan_amount = np.random.uniform(10000, 1000000, num_samples)
    
    # Feature 2: Existing Total Debt (₹0 to ₹8,00,000)
    existing_debt = np.random.uniform(0, 800000, num_samples)
    
    # Feature 3: Number of Active Loans (0 to 5)
    num_active_loans = np.random.randint(0, 6, num_samples)
    
    # Feature 4: Debt-to-Income Ratio (0.0 to 1.5)
    debt_ratio = np.random.uniform(0.0, 1.5, num_samples)
    
    # Feature 5: Number of Banks Borrowed From (1 to 5)
    num_banks = np.random.randint(1, 6, num_samples)
    
    # Feature 6: Credit Score (300 to 900)
    credit_score = np.random.randint(300, 900, num_samples)
    
    # Feature 7: Employment Years (0 to 30)
    employment_years = np.random.randint(0, 31, num_samples)
    
    # Feature 8: Income (₹2,00,000 to ₹50,00,000)
    income = np.random.uniform(200000, 5000000, num_samples)
    
    # TARGET: Is Default (0 = No, 1 = Yes)
    # We create realistic patterns where defaults are more likely when:
    # - High debt ratio
    # - Low credit score
    # - Many active loans
    # - High loan amount relative to income
    # - Low employment years
    
    default_probability = (
        (debt_ratio * 0.35) +                          # High debt ratio = high risk
        ((900 - credit_score) / 900 * 0.25) +          # Low credit score = high risk
        (num_active_loans / 5 * 0.15) +                # Many loans = high risk
        (loan_amount / income * 0.15) +                # High loan/income = high risk
        ((30 - employment_years) / 30 * 0.10)          # Low experience = high risk
    )
    
    # Add some randomness
    default_probability = np.clip(default_probability + np.random.normal(0, 0.05, num_samples), 0, 1)
    
    # Convert to binary (default if probability > 0.5)
    is_default = (default_probability > 0.5).astype(int)
    
    # Create DataFrame
    df = pd.DataFrame({
        'loan_amount': loan_amount,
        'existing_debt': existing_debt,
        'num_active_loans': num_active_loans,
        'debt_ratio': debt_ratio,
        'num_banks': num_banks,
        'credit_score': credit_score,
        'employment_years': employment_years,
        'income': income,
        'is_default': is_default
    })
    
    return df

def train_model():
    """Train the Random Forest model and save it."""
    print("=" * 60)
    print("BankSafe ML Model Training")
    print("=" * 60)
    
    # 1. Generate synthetic data
    print("\n[1/4] Generating synthetic loan data...")
    df = generate_synthetic_data(5000)
    print(f"  ✓ Generated {len(df)} loan records")
    print(f"  ✓ Default rate: {df['is_default'].mean()*100:.1f}%")
    
    # 2. Prepare features and target
    print("\n[2/4] Preparing training data...")
    feature_columns = [
        'loan_amount', 'existing_debt', 'num_active_loans',
        'debt_ratio', 'num_banks', 'credit_score',
        'employment_years', 'income'
    ]
    
    X = df[feature_columns]
    y = df['is_default']
    
    # Split into train/test
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    print(f"  ✓ Training set: {len(X_train)} samples")
    print(f"  ✓ Test set: {len(X_test)} samples")
    
    # 3. Train Random Forest model
    print("\n[3/4] Training Random Forest model...")
    model = RandomForestClassifier(
        n_estimators=100,
        max_depth=10,
        min_samples_split=5,
        min_samples_leaf=2,
        random_state=42,
        n_jobs=-1
    )
    model.fit(X_train, y_train)
    
    # 4. Evaluate model
    print("\n[4/4] Evaluating model...")
    y_pred = model.predict(X_test)
    accuracy = accuracy_score(y_test, y_pred)
    print(f"  ✓ Model Accuracy: {accuracy*100:.2f}%")
    print("\n  Classification Report:")
    print(classification_report(y_test, y_pred, target_names=['No Default', 'Default']))
    
    # Feature importance
    print("  Feature Importance:")
    for feature, importance in sorted(zip(feature_columns, model.feature_importances_), 
                                      key=lambda x: x[1], reverse=True):
        print(f"    - {feature}: {importance*100:.2f}%")
    
    # 5. Save the model
    model_path = os.path.join(os.path.dirname(__file__), 'app', 'services', 'ml_model.joblib')
    joblib.dump(model, model_path)
    print(f"\n✓ Model saved to: {model_path}")
    print("=" * 60)
    print("Training complete! Model is ready for use.")
    print("=" * 60)

if __name__ == "__main__":
    train_model()