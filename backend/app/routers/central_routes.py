from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from app.database import get_supabase
from app.schemas.central import ReviewDecision
from app.services.hash_service import HashService
from datetime import datetime
import csv
import io

router = APIRouter()

@router.get("/analytics")
def get_analytics():
    """Get analytics data for Central Bank dashboard"""
    supabase = get_supabase()
    
    # Get review counts by status
    reviews_response = supabase.table("central_reviews").select("status").execute()
    
    pending_count = sum(1 for r in reviews_response.data if r["status"] == "pending")
    approved_count = sum(1 for r in reviews_response.data if r["status"] == "approved")
    rejected_count = sum(1 for r in reviews_response.data if r["status"] == "rejected")
    
    # Get active loans count
    loans_response = supabase.table("loans").select("status").execute()
    active_loans = sum(1 for l in loans_response.data if l["status"] == "active")
    
    return {
        "reviews": {
            "pending": pending_count,
            "approved": approved_count,
            "rejected": rejected_count
        },
        "loans": {
            "active": active_loans
        }
    }

@router.get("/pending-reviews")
def get_pending_reviews():
    """Get all pending reviews for Central Bank"""
    supabase = get_supabase()
    
    reviews_response = supabase.table("central_reviews").select("*").eq("status", "pending").execute()
    
    result = []
    for review in reviews_response.data:
        # Get applicant details
        applicant_response = supabase.table("applicants").select("full_name, email, phone").eq(
            "id", review["applicant_id"]
        ).execute()
        
        # Get reviewing bank name
        bank_response = supabase.table("banks").select("name").eq(
            "id", review["reviewing_bank_id"]
        ).execute()
        
        # Get existing loans
        loans_response = supabase.table("loans").select("amount, status").eq(
            "applicant_id", review["applicant_id"]
        ).execute()
        
        result.append({
            "review": review,
            "applicant": applicant_response.data[0] if applicant_response.data else {"full_name": "Unknown", "email": "", "phone": ""},
            "reviewing_bank_name": bank_response.data[0]["name"] if bank_response.data else "Unknown Bank",
            "existing_loans": loans_response.data
        })
    
    return result

@router.put("/review/{review_id}/decide")
def decide_review(review_id: int, decision: ReviewDecision):
    """Central Bank approves or rejects a review"""
    supabase = get_supabase()
    
    # Get the review
    review_response = supabase.table("central_reviews").select("*").eq("id", review_id).execute()
    
    if not review_response.data:
        raise HTTPException(status_code=404, detail="Review not found")
    
    review = review_response.data[0]
    
    # Update review status
    supabase.table("central_reviews").update({
        "status": decision.status,
        "regulator_notes": decision.regulator_notes,
        "decided_at": datetime.now().isoformat()
    }).eq("id", review_id).execute()
    
    # If approved, create the loan
    if decision.status == "approved":
        supabase.table("loans").insert({
            "applicant_id": review["applicant_id"],
            "bank_id": review["reviewing_bank_id"],
            "amount": review["new_loan_requested_amount"],
            "status": "active",
            "reason": review["reason_for_loan"]
        }).execute()
    
    # Log the decision
    supabase.table("audit_logs").insert({
        "bank_id": review["reviewing_bank_id"],
        "action": "CENTRAL_DECISION",
        "details": {
            "review_id": review_id,
            "decision": decision.status,
            "notes": decision.regulator_notes
        }
    }).execute()
    
    return {
        "message": f"Review {decision.status} successfully",
        "review_id": review_id
    }

@router.get("/audit-logs")
def get_audit_logs():
    """Get all audit logs for Central Bank"""
    supabase = get_supabase()
    
    response = supabase.table("audit_logs").select("*").order("created_at", desc=True).execute()
    
    return response.data

@router.get("/export-audit-logs")
def export_audit_logs():
    """Export all audit logs as a CSV file for regulatory compliance"""
    supabase = get_supabase()
    
    # Fetch all audit logs, ordered by newest first
    response = supabase.table("audit_logs").select("*").order("created_at", desc=True).execute()
    
    if not response.data:
        raise HTTPException(status_code=404, detail="No audit logs found")
    
    # Create an in-memory CSV file
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Write CSV Header
    writer.writerow([
        "Log ID", "Timestamp", "Bank ID", "Action", "Details", "IP Address"
    ])
    
    # Write CSV Rows
    for log in response.data:
        writer.writerow([
            log.get("id", ""),
            log.get("created_at", ""),
            log.get("bank_id", ""),
            log.get("action", ""),
            str(log.get("details", {})).replace('"', '""'),  # Escape quotes in JSON
            log.get("ip_address", "N/A")
        ])
    
    # Get the CSV string and encode to bytes
    csv_data = output.getvalue()
    
    # Return as a downloadable file
    return Response(
        content=csv_data.encode('utf-8'),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=audit_logs_export.csv"}
    )
@router.get("/regulatory-report")
def get_regulatory_report():
    """Generate automated monthly regulatory compliance report"""
    supabase = get_supabase()
    
    # 1. Total Loans & Active Loans
    all_loans = supabase.table("loans").select("amount, status").execute().data
    total_loans_count = len(all_loans)
    total_disbursed = sum(l["amount"] for l in all_loans)
    active_loans = [l for l in all_loans if l["status"] == "active"]
    active_disbursed = sum(l["amount"] for l in active_loans)
    
    # 2. Non-Performing Assets (NPAs) = Defaulted loans
    npa_loans = [l for l in all_loans if l["status"] == "defaulted"]
    npa_count = len(npa_loans)
    npa_amount = sum(l["amount"] for l in npa_loans)
    npa_ratio = (npa_amount / total_disbursed * 100) if total_disbursed > 0 else 0
    
    # 3. Fraud & Escalation Metrics
    reviews = supabase.table("central_reviews").select("status").execute().data
    total_reviews = len(reviews)
    rejected_reviews = sum(1 for r in reviews if r["status"] == "rejected")
    
    disputes = supabase.table("disputes").select("status").execute().data
    total_disputes = len(disputes)
    resolved_disputes = sum(1 for d in disputes if d["status"] == "resolved")
    
    # 4. Bank-wise Distribution
    banks = supabase.table("banks").select("id, name").execute().data
    bank_stats = []
    for bank in banks:
        bank_loans = [l for l in all_loans if l.get("bank_id") == bank["id"]]
        bank_stats.append({
            "bank_name": bank["name"],
            "total_loans": len(bank_loans),
            "total_amount": sum(l["amount"] for l in bank_loans)
        })
    
    return {
        "summary": {
            "total_loans_disbursed": total_disbursed,
            "active_loans_count": len(active_loans),
            "active_disbursed_amount": active_disbursed,
            "npa_count": npa_count,
            "npa_amount": npa_amount,
            "npa_ratio_percent": round(npa_ratio, 2),
            "total_reviews": total_reviews,
            "rejected_to_prevent_fraud": rejected_reviews,
            "total_disputes": total_disputes,
            "resolved_disputes": resolved_disputes
        },
        "bank_distribution": bank_stats,
        "report_generated_at": datetime.now().isoformat()
    }