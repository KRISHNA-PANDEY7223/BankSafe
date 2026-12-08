from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class DisputeCreate(BaseModel):
    national_id: str
    customer_name: str
    customer_email: str
    customer_phone: str
    dispute_reason: str
    evidence_description: Optional[str] = None

class DisputeUpdate(BaseModel):
    status: str
    resolution_notes: Optional[str] = None