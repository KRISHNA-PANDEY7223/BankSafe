from fastapi import APIRouter, HTTPException
from app.database import get_supabase
from app.schemas.lists import ListEntry, ListResponse
from app.services.hash_service import HashService

router = APIRouter()

# ------------------------------------------------------------------
# WHITELIST ENDPOINTS
# ------------------------------------------------------------------

@router.get("/whitelist/{bank_id}")
def get_whitelist(bank_id: int):
    """Get all whitelisted customers for a bank"""
    supabase = get_supabase()
    response = supabase.table("whitelist").select("*").eq("bank_id", bank_id).execute()
    
    result = []
    for item in response.data:
        result.append({
            "id": item["id"],
            "national_id": item["hashed_national_id"][:16] + "...",  # Partial hash for display
            "customer_name": item["customer_name"],
            "reason": item["reason"],
            "added_at": item["added_at"]
        })
    
    return result

@router.post("/whitelist/{bank_id}")
def add_to_whitelist(bank_id: int, entry: ListEntry):
    """Add a customer to the whitelist"""
    supabase = get_supabase()
    hashed_id = HashService.hash_national_id(entry.national_id)
    
    try:
        response = supabase.table("whitelist").insert({
            "bank_id": bank_id,
            "hashed_national_id": hashed_id,
            "customer_name": entry.customer_name,
            "reason": entry.reason
        }).execute()
        
        return {"message": "Customer added to whitelist", "id": response.data[0]["id"]}
    except Exception as e:
        if "duplicate" in str(e).lower():
            raise HTTPException(status_code=400, detail="Customer already in whitelist")
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/whitelist/{bank_id}/{entry_id}")
def remove_from_whitelist(bank_id: int, entry_id: int):
    """Remove a customer from the whitelist"""
    supabase = get_supabase()
    supabase.table("whitelist").delete().eq("id", entry_id).eq("bank_id", bank_id).execute()
    return {"message": "Customer removed from whitelist"}

# ------------------------------------------------------------------
# BLACKLIST ENDPOINTS
# ------------------------------------------------------------------

@router.get("/blacklist/{bank_id}")
def get_blacklist(bank_id: int):
    """Get all blacklisted customers for a bank"""
    supabase = get_supabase()
    response = supabase.table("blacklist").select("*").eq("bank_id", bank_id).execute()
    
    result = []
    for item in response.data:
        result.append({
            "id": item["id"],
            "national_id": item["hashed_national_id"][:16] + "...",
            "customer_name": item["customer_name"],
            "reason": item["reason"],
            "added_at": item["added_at"]
        })
    
    return result

@router.post("/blacklist/{bank_id}")
def add_to_blacklist(bank_id: int, entry: ListEntry):
    """Add a customer to the blacklist"""
    supabase = get_supabase()
    hashed_id = HashService.hash_national_id(entry.national_id)
    
    try:
        response = supabase.table("blacklist").insert({
            "bank_id": bank_id,
            "hashed_national_id": hashed_id,
            "customer_name": entry.customer_name,
            "reason": entry.reason
        }).execute()
        
        return {"message": "Customer added to blacklist", "id": response.data[0]["id"]}
    except Exception as e:
        if "duplicate" in str(e).lower():
            raise HTTPException(status_code=400, detail="Customer already in blacklist")
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/blacklist/{bank_id}/{entry_id}")
def remove_from_blacklist(bank_id: int, entry_id: int):
    """Remove a customer from the blacklist"""
    supabase = get_supabase()
    supabase.table("blacklist").delete().eq("id", entry_id).eq("bank_id", bank_id).execute()
    return {"message": "Customer removed from blacklist"}