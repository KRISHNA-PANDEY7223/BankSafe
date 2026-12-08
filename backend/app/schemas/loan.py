from pydantic import BaseModel
from typing import Optional
from datetime import date

class LoanApplication(BaseModel):
    national_id: str
    name: str
    email: str
    phone: str
    amount: float
    bank_id: int
    visit_date: date
    reason: str
    pan_number: Optional[str] = None
    address: Optional[str] = None

class LoanCheckResponse(BaseModel):
    status: str
    message: str
    risk_score: int
    review_id: Optional[int] = None
    total_existing_debt: Optional[float] = None
    defaulted_count: Optional[int] = None
    identity_match_details: Optional[dict] = None
    rule_based_score: Optional[int] = None
    ml_risk_score: Optional[int] = None
    ml_default_probability: Optional[float] = None
    ml_risk_category: Optional[str] = None
    ml_available: Optional[bool] = None
    active_loan_count: Optional[int] = None
    linked_identities_count: Optional[int] = None

class LoanCreate(BaseModel):
    applicant_id: int
    bank_id: int
    amount: float
    reason: str