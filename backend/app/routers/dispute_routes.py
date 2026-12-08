from fastapi import APIRouter, HTTPException
from app.database import get_supabase
from app.schemas.dispute import DisputeCreate, DisputeUpdate
from app.services.hash_service import HashService
from datetime import datetime

router = APIRouter()

@router.post("/submit-dispute")
def submit_dispute(dispute: DisputeCreate):
    """Customer submits a dispute for wrongful flagging"""
    supabase = get_supabase()
    
    # Clean the input: remove extra spaces
    clean_national_id = dispute.national_id.strip()
    hashed_id = HashService.hash_national_id(clean_national_id)
    
    # Find applicant by national ID
    applicant_response = supabase.table("applicants").select("id").eq(
        "hashed_national_id", hashed_id
    ).execute()
    
    if not applicant_response.data:
        raise HTTPException(status_code=404, detail="No records found for this National ID. Please apply for a loan first.")
    
    applicant_id = applicant_response.data[0]["id"]
    
    # Create dispute
    response = supabase.table("disputes").insert({
        "applicant_id": applicant_id,
        "national_id": clean_national_id,
        "customer_name": dispute.customer_name.strip(),
        "customer_email": dispute.customer_email.strip().lower(),
        "customer_phone": dispute.customer_phone.strip(),
        "dispute_reason": dispute.dispute_reason.strip(),
        "evidence_description": dispute.evidence_description.strip() if dispute.evidence_description else None,
        "status": "pending"
    }).execute()
    
    # Log the action
    supabase.table("audit_logs").insert({
        "action": "DISPUTE_SUBMITTED",
        "details": {
            "dispute_id": response.data[0]["id"],
            "national_id_hash": hashed_id[:16] + "..."
        }
    }).execute()
    
    return {
        "message": "Dispute submitted successfully",
        "dispute_id": response.data[0]["id"]
    }

@router.get("/pending-disputes")
def get_pending_disputes():
    """Get all pending disputes for Central Bank review"""
    supabase = get_supabase()
    
    response = supabase.table("disputes").select("*").eq("status", "pending").execute()
    
    result = []
    for dispute in response.data:
        # Get applicant's loan history
        loans_response = supabase.table("loans").select("amount, status, bank_id").eq(
            "applicant_id", dispute["applicant_id"]
        ).execute()
        
        result.append({
            "dispute": dispute,
            "existing_loans": loans_response.data
        })
    
    return result

@router.put("/dispute/{dispute_id}/resolve")
def resolve_dispute(dispute_id: int, update: DisputeUpdate):
    """Central Bank resolves a dispute"""
    supabase = get_supabase()
    
    # Get the dispute
    dispute_response = supabase.table("disputes").select("*").eq("id", dispute_id).execute()
    
    if not dispute_response.data:
        raise HTTPException(status_code=404, detail="Dispute not found")
    
    dispute = dispute_response.data[0]
    
    # Update dispute status
    supabase.table("disputes").update({
        "status": update.status,
        "resolution_notes": update.resolution_notes,
        "resolved_at": datetime.now().isoformat()
    }).eq("id", dispute_id).execute()
    
    # If dispute is resolved in favor of customer, clear their flags
    if update.status == "resolved":
        # Remove from blacklist if they were wrongly blacklisted
        hashed_id = HashService.hash_national_id(dispute["national_id"])
        supabase.table("blacklist").delete().eq(
            "hashed_national_id", hashed_id
        ).execute()
    
    # Log the resolution
    supabase.table("audit_logs").insert({
        "action": "DISPUTE_RESOLVED",
        "details": {
            "dispute_id": dispute_id,
            "resolution": update.status,
            "national_id_hash": HashService.hash_national_id(dispute["national_id"])[:16] + "..."
        }
    }).execute()
    
    return {
        "message": f"Dispute {update.status} successfully",
        "dispute_id": dispute_id
    }

@router.get("/my-disputes/{national_id}")
def get_customer_disputes(national_id: str):
    """Customer checks their dispute status (case-insensitive)"""
    supabase = get_supabase()
    
    # Clean the input: remove extra spaces
    clean_national_id = national_id.strip()
    
    # Use ilike for case-insensitive matching in PostgreSQL
    response = supabase.table("disputes").select("*").ilike(
        "national_id", clean_national_id
    ).order("created_at", desc=True).execute()
    
    return response.data  # <-- THIS WAS MISSING IN YOUR CODE!

@router.get("/my-loans/{national_id}")
def get_customer_loans(national_id: str):
    """Customer checks their loan status, interest rates, and policies"""
    supabase = get_supabase()
    
    # Clean the input
    clean_national_id = national_id.strip()
    hashed_id = HashService.hash_national_id(clean_national_id)
    
    # Find applicant
    applicant_response = supabase.table("applicants").select("id, full_name, email, phone").eq(
        "hashed_national_id", hashed_id
    ).execute()
    
    if not applicant_response.data:
        raise HTTPException(status_code=404, detail="No records found for this National ID")
    
    applicant = applicant_response.data[0]
    
    # Get all loans for this applicant
    loans_response = supabase.table("loans").select("*").eq(
        "applicant_id", applicant["id"]
    ).order("applied_date", desc=True).execute()
    
    # Get rejected reviews (for rejected/pending loans)
    reviews_response = supabase.table("central_reviews").select("*").eq(
        "applicant_id", applicant["id"]
    ).order("created_at", desc=True).execute()
    
    # Get bank names
    banks_response = supabase.table("banks").select("id, name").execute()
    bank_map = {bank["id"]: bank["name"] for bank in banks_response.data}
    
    # Build detailed loan info
    loans_data = []
    for loan in loans_response.data:
        loan_info = {
            "id": loan["id"],
            "amount": loan["amount"],
            "status": loan["status"],
            "reason": loan.get("reason", ""),
            "applied_date": loan.get("applied_date"),
            "bank_name": bank_map.get(loan["bank_id"], "Unknown Bank"),
            "bank_id": loan["bank_id"]
        }
        
        # If loan is ACTIVE (approved), calculate interest, EMI, and show policy
        if loan["status"] == "active":
            # Interest rate based on loan amount (simplified risk-based pricing)
            if loan["amount"] < 200000:
                interest_rate = 8.5
                risk_category = "LOW"
            elif loan["amount"] < 500000:
                interest_rate = 10.5
                risk_category = "MEDIUM"
            else:
                interest_rate = 13.5
                risk_category = "HIGH"
            
            # Tenure: 5 years (60 months) - standard
            tenure_months = 60
            monthly_rate = interest_rate / 12 / 100
            
            # EMI calculation: EMI = P × r × (1+r)^n / ((1+r)^n - 1)
            emi = loan["amount"] * monthly_rate * ((1 + monthly_rate) ** tenure_months) / (((1 + monthly_rate) ** tenure_months) - 1)
            total_payable = emi * tenure_months
            total_interest = total_payable - loan["amount"]
            
            loan_info.update({
                "interest_rate": interest_rate,
                "risk_category": risk_category,
                "tenure_months": tenure_months,
                "tenure_years": 5,
                "emi": round(emi, 2),
                "total_payable": round(total_payable, 2),
                "total_interest": round(total_interest, 2),
                "processing_fee": round(loan["amount"] * 0.01, 2),
                "prepayment_charges": "2% of outstanding principal in first year, nil thereafter",
                "late_payment_penalty": "2% per month on overdue amount",
                "policy_details": {
                    "moratorium_period": "None - EMI starts from next month",
                    "foreclosure": "Allowed after 6 months with 2% charges",
                    "part_payment": "Minimum 25% of principal, allowed twice a year",
                    "documentation": "Standard KYC, income proof, property documents (if secured)"
                }
            })
        
        # If loan is in pending review, get review details
        elif loan["status"] == "pending_review":
            matching_review = next(
                (r for r in reviews_response.data if r.get("status") == "pending"),
                None
            )
            if matching_review:
                loan_info["review_status"] = "Under Central Bank Review"
                loan_info["review_id"] = matching_review["id"]
        
        loans_data.append(loan_info)
    
    # Also include pending reviews that don't have loans yet (escalated applications)
    pending_reviews = [
        r for r in reviews_response.data 
        if r["status"] == "pending"
    ]
    
    for review in pending_reviews:
        # Check if this review already has a corresponding loan
        has_loan = any(l.get("review_id") == review["id"] for l in loans_data)
        if not has_loan:
            loans_data.append({
                "id": f"review_{review['id']}",
                "amount": review["new_loan_requested_amount"],
                "status": "pending_review",
                "reason": review.get("reason_for_loan", ""),
                "applied_date": review.get("visit_date"),
                "bank_name": bank_map.get(review["reviewing_bank_id"], "Unknown Bank"),
                "review_status": "Under Central Bank Review",
                "review_id": review["id"]
            })
    
    return {
        "customer": {
            "name": applicant["full_name"],
            "email": applicant["email"],
            "phone": applicant["phone"]
        },
        "total_loans": len([l for l in loans_data if l["status"] == "active"]),
        "total_active_debt": sum(l["amount"] for l in loans_data if l["status"] == "active"),
        "loans": loans_data
    }