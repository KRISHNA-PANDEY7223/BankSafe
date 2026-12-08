from pydantic import BaseModel
from typing import Optional
from datetime import datetime, date

class ReviewCreate(BaseModel):
    applicant_id: int
    reviewing_bank_id: int
    new_loan_requested_amount: float
    visit_date: date
    reason_for_loan: str

class ReviewUpdate(BaseModel):
    status: str
    regulator_notes: Optional[str] = None