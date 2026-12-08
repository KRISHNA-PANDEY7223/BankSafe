"""
BankSafe ML Service
===================
Loads the trained Random Forest model and provides risk scoring predictions.
"""

import joblib
import os
import numpy as np

class MLRiskScorer:
    def __init__(self):
        self.model = None
        self.feature_columns = [
            'loan_amount', 'existing_debt', 'num_active_loans',
            'debt_ratio', 'num_banks', 'credit_score',
            'employment_years', 'income'
        ]
        self._load_model()
    
    def _load_model(self):
        """Load the trained model from disk."""
        model_path = os.path.join(os.path.dirname(__file__), 'ml_model.joblib')
        if os.path.exists(model_path):
            self.model = joblib.load(model_path)
            print(f"✓ ML Model loaded successfully from {model_path}")
        else:
            print(f"✗ ML Model not found at {model_path}. ML scoring will be disabled.")
            self.model = None
    
    def predict_risk_score(self, loan_amount: float, existing_debt: float, 
                           num_active_loans: int, num_banks: int,
                           credit_score: int = 700, employment_years: int = 5,
                           income: float = 500000) -> dict:
        """
        Predict the risk score using the ML model.
        
        Returns a dict with:
        - ml_risk_score: 0-100 (higher = riskier)
        - default_probability: 0.0-1.0
        - risk_category: 'LOW', 'MEDIUM', 'HIGH', 'VERY_HIGH'
        """
        if self.model is None:
            return {
                "ml_risk_score": 50,
                "default_probability": 0.5,
                "risk_category": "MEDIUM",
                "ml_available": False
            }
        
        # Calculate debt ratio
        debt_ratio = existing_debt / income if income > 0 else 0
        debt_ratio = min(debt_ratio, 2.0)  # Cap at 2.0
        
        # Prepare feature vector
        features = np.array([[
            loan_amount,
            existing_debt,
            num_active_loans,
            debt_ratio,
            num_banks,
            credit_score,
            employment_years,
            income
        ]])
        
        # Get probability of default
        try:
            default_probability = self.model.predict_proba(features)[0][1]
        except Exception as e:
            print(f"ML prediction error: {e}")
            return {
                "ml_risk_score": 50,
                "default_probability": 0.5,
                "risk_category": "MEDIUM",
                "ml_available": False
            }
        
        # Convert probability to risk score (0-100)
        ml_risk_score = int(default_probability * 100)
        
        # Categorize risk
        if ml_risk_score < 30:
            risk_category = "LOW"
        elif ml_risk_score < 60:
            risk_category = "MEDIUM"
        elif ml_risk_score < 80:
            risk_category = "HIGH"
        else:
            risk_category = "VERY_HIGH"
        
        return {
            "ml_risk_score": ml_risk_score,
            "default_probability": round(default_probability, 4),
            "risk_category": risk_category,
            "ml_available": True
        }

# Singleton instance
ml_scorer = MLRiskScorer()