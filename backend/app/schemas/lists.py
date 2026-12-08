from pydantic import BaseModel
from typing import Optional

class ListEntry(BaseModel):
    national_id: str
    customer_name: Optional[str] = None
    reason: Optional[str] = None

class ListResponse(BaseModel):
    id: int
    national_id: str
    customer_name: Optional[str]
    reason: Optional[str]
    added_at: str