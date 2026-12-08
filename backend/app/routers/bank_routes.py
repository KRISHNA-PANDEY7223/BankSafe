from fastapi import APIRouter, HTTPException
from passlib.context import CryptContext
from jose import jwt
from datetime import datetime, timedelta
from app.database import get_supabase
from app.schemas.bank import LoginRequest, Token

router = APIRouter()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

SECRET_KEY = "your-secret-key-change-in-production"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

@router.post("/login", response_model=Token)
def login(credentials: LoginRequest):
    """Login endpoint for bank officers and central bank admin"""
    supabase = get_supabase()
    
    # Find user by username
    response = supabase.table("users").select("*").eq("username", credentials.username).execute()
    
    if not response.data:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user = response.data[0]
    
    # Verify password (flexible: checks both 'hashed_password' and 'password' column names)
    stored_password = user.get("hashed_password") or user.get("password")
    
    if not stored_password or not pwd_context.verify(credentials.password, stored_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Get bank info if user is linked to a bank
    bank_info = None
    if user.get("bank_id"):
        bank_response = supabase.table("banks").select("id, name").eq("id", user["bank_id"]).execute()
        if bank_response.data:
            bank_info = {
                "id": bank_response.data[0]["id"],
                "name": bank_response.data[0]["name"]
            }
    
    # Create JWT token with user info INCLUDING bank_id
    access_token = create_access_token(
        data={
            "sub": user["username"],
            "role": user["role"],
            "user_id": user["id"],
            "bank_id": user.get("bank_id")
        }
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": user["role"],
        "username": user["username"],
        "bank": bank_info
    }

@router.get("/info")
def get_bank_info():
    """Get list of all banks"""
    supabase = get_supabase()
    response = supabase.table("banks").select("id, name").execute()
    return response.data