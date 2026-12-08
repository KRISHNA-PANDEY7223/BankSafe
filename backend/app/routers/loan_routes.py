from fastapi import APIRouter, HTTPException, Request
from app.database import get_supabase
from app.schemas.loan import LoanApplication, LoanCheckResponse, LoanCreate
from app.services.risk_engine import RiskEngine
from app.services.hash_service import HashService

router = APIRouter()

@router.post("/check-eligibility", response_model=LoanCheckResponse)
def check_loan_eligibility(application: LoanApplication, request: Request):
    """
    Main endpoint: Bank checks if customer is eligible for loan.
    Now includes multi-parameter identity tracking AND IP Fraud Ring Detection.
    """
    supabase = get_supabase()
    risk_engine = RiskEngine()
    
    # Capture the client's IP address
    client_ip = request.client.host if request.client else "unknown"
    
    # 1. Run the comprehensive risk engine with all parameters + IP
    result = risk_engine.check_loan_eligibility(
        national_id=application.national_id,
        requested_amount=application.amount,
        bank_id=application.bank_id,
        phone=application.phone,
        email=application.email,
        pan_number=application.pan_number,
        address=application.address,
        ip_address=client_ip  # Pass IP for fraud ring detection
    )
    
    # 2. Get or create applicant with all hashed identifiers
    hashed_id = HashService.hash_national_id(application.national_id)
    hashed_phone = HashService.hash_phone(application.phone)
    hashed_email = HashService.hash_email(application.email)
    hashed_pan = HashService.hash_pan(application.pan_number) if application.pan_number else None
    hashed_address = HashService.hash_address(application.address) if application.address else None
    
    applicant_response = supabase.table("applicants").select("id").eq("hashed_national_id", hashed_id).execute()
    
    if not applicant_response.data:
        # Create new applicant with all identifiers
        new_applicant = supabase.table("applicants").insert({
            "hashed_national_id": hashed_id,
            "full_name": application.name,
            "email": application.email,
            "phone": application.phone,
            "phone_hash": hashed_phone,
            "email_hash": hashed_email,
            "pan_hash": hashed_pan,
            "address_hash": hashed_address
        }).execute()
        applicant_id = new_applicant.data[0]["id"]
    else:
        applicant_id = applicant_response.data[0]["id"]
        # Update with any new identifiers
        supabase.table("applicants").update({
            "phone_hash": hashed_phone,
            "email_hash": hashed_email,
            "pan_hash": hashed_pan,
            "address_hash": hashed_address
        }).eq("id", applicant_id).execute()
    
    # 3. Handle different statuses
    if result["status"] == "CLEAR":
        # AUTO-SAVE THE APPROVED LOAN
        supabase.table("loans").insert({
            "applicant_id": applicant_id,
            "bank_id": application.bank_id,
            "amount": application.amount,
            "status": "active",
            "reason": application.reason
        }).execute()
        result["message"] = "Loan approved and saved"
    
    elif result["status"] == "ESCALATE":
        # Create escalation review
        review_id = risk_engine.create_escalation_review(
            applicant_id=applicant_id,
            bank_id=application.bank_id,
            requested_amount=application.amount,
            visit_date=str(application.visit_date),
            reason=application.reason
        )
        result["review_id"] = review_id
    
    # 4. Log the action WITH IP ADDRESS
    supabase.table("audit_logs").insert({
        "bank_id": application.bank_id,
        "action": "LOAN_CHECK",
        "details": {
            "amount": application.amount, 
            "result": result["status"],
            "national_id_hash": hashed_id
        },
        "ip_address": client_ip  # Save IP for future fraud ring detection
    }).execute()
    
    return result

@router.post("/create-loan")
def create_loan(loan_data: LoanCreate):
    """Create a new active loan record after approval"""
    supabase = get_supabase()
    
    response = supabase.table("loans").insert({
        "applicant_id": loan_data.applicant_id,
        "bank_id": loan_data.bank_id,
        "amount": loan_data.amount,
        "status": "active",
        "reason": loan_data.reason
    }).execute()
    
    return {"message": "Loan created successfully", "loan_id": response.data[0]["id"]}