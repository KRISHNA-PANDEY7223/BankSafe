from pydantic import BaseModel
from typing import Optional

class ReviewDecision(BaseModel):
    status: str  # 'approved' or 'rejected'
    regulator_notes: Optional[str] = None