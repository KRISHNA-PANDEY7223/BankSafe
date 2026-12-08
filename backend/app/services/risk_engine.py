from app.database import get_supabase
from app.services.hash_service import HashService
from app.services.ml_service import ml_scorer
import uuid


class RiskEngine:
    def __init__(self):
        self.supabase = get_supabase()
        self.DEBT_THRESHOLD = 500000
        self.MAX_ACTIVE_LOANS = 3

    def _ml_fields(self, loan_amount, existing_debt, num_active_loans, num_banks):
        """Get ML prediction and return fields to merge into any response."""
        try:
            prediction = ml_scorer.predict_risk_score(
                loan_amount=loan_amount,
                existing_debt=existing_debt,
                num_active_loans=num_active_loans,
                num_banks=num_banks,
            )
        except Exception as e:
            print(f"ML prediction failed: {e}")
            prediction = {
                "ml_risk_score": 50,
                "default_probability": 0.5,
                "risk_category": "MEDIUM",
                "ml_available": False,
            }

        return {
            "ml_risk_score": prediction["ml_risk_score"],
            "ml_default_probability": prediction["default_probability"],
            "ml_risk_category": prediction["risk_category"],
            "ml_available": prediction["ml_available"],
        }

    def check_loan_eligibility(
        self,
        national_id: str,
        requested_amount: float,
        bank_id: int,
        phone: str = None,
        email: str = None,
        pan_number: str = None,
        address: str = None,
        ip_address: str = None,
    ):
        """
        Hybrid Risk Assessment:
        1. Whitelist / Blacklist check (highest priority)
        2. Identity cluster matching (phone / email / PAN)
        3. Default detection
        4. Debt burden + loan count + multi-bank exposure
        5. Rule-based score + ML score
        """
        hashed_national_id = HashService.hash_national_id(national_id)
        hashed_phone = HashService.hash_phone(phone)
        hashed_email = HashService.hash_email(email)
        hashed_pan = HashService.hash_pan(pan_number)

        # --------------------------------------------------------------
        # 1. CHECK WHITELIST & BLACKLIST (HIGHEST PRIORITY)
        # --------------------------------------------------------------
        blacklist_check = (
            self.supabase.table("blacklist")
            .select("id")
            .eq("bank_id", bank_id)
            .eq("hashed_national_id", hashed_national_id)
            .execute()
        )

        if blacklist_check.data:
            result = {
                "status": "REJECTED",
                "message": "Customer is blacklisted by this bank. Loan application denied.",
                "risk_score": 100,
                "rule_based_score": 100,
                "blacklisted": True,
            }
            result.update(self._ml_fields(requested_amount, 0, 0, 1))
            return result

        whitelist_check = (
            self.supabase.table("whitelist")
            .select("id")
            .eq("bank_id", bank_id)
            .eq("hashed_national_id", hashed_national_id)
            .execute()
        )

        if whitelist_check.data:
            result = {
                "status": "CLEAR",
                "message": "Customer is whitelisted. Auto-approved.",
                "risk_score": 0,
                "rule_based_score": 0,
                "whitelisted": True,
            }
            result.update(self._ml_fields(requested_amount, 0, 0, 1))
            return result

        # --------------------------------------------------------------
        # 2. SUSPICIOUS IDENTITY CHANGE
        # --------------------------------------------------------------
        identity_match = self._check_identity_cluster(
            hashed_national_id, hashed_phone, hashed_email, hashed_pan
        )

        if identity_match and identity_match.get("suspicious"):
            result = {
                "status": "ESCALATE",
                "message": (
                    f"SUSPICIOUS: Same {identity_match['match_type']} found with "
                    f"different National ID. Possible identity fraud."
                ),
                "risk_score": 95,
                "rule_based_score": 95,
                "requires_review": True,
                "identity_match_details": identity_match,
            }
            result.update(self._ml_fields(requested_amount, 0, 0, 1))
            return result

        # --------------------------------------------------------------
        # 3. FIND ALL LINKED IDENTITIES
        # --------------------------------------------------------------
        matched_applicant_ids = self._find_applicants_by_secondary_identifiers(
            hashed_phone, hashed_email, hashed_pan
        )

        primary_applicant = (
            self.supabase.table("applicants")
            .select("id")
            .eq("hashed_national_id", hashed_national_id)
            .execute()
        )
        if primary_applicant.data:
            matched_applicant_ids.add(primary_applicant.data[0]["id"])

        if not matched_applicant_ids:
            self._create_identity_cluster(
                hashed_national_id, hashed_phone, hashed_email, hashed_pan
            )
            result = {
                "status": "CLEAR",
                "message": "No previous records found",
                "risk_score": 0,
                "rule_based_score": 0,
            }
            result.update(self._ml_fields(requested_amount, 0, 0, 1))
            return result

        # --------------------------------------------------------------
        # 4. FETCH ALL LOANS FOR LINKED IDENTITIES
        # --------------------------------------------------------------
        all_loans = []
        for applicant_id in matched_applicant_ids:
            loans_response = (
                self.supabase.table("loans")
                .select("id, amount, status, applied_date, bank_id, applicant_id")
                .eq("applicant_id", applicant_id)
                .execute()
            )
            all_loans.extend(loans_response.data)

        if not all_loans:
            result = {
                "status": "CLEAR",
                "message": "No active loans found",
                "risk_score": 0,
                "rule_based_score": 0,
            }
            result.update(self._ml_fields(requested_amount, 0, 0, 1))
            return result

        # --------------------------------------------------------------
        # 5. DEFAULTED LOANS -> REJECT
        # --------------------------------------------------------------
        defaulted_loans = [l for l in all_loans if l["status"] == "defaulted"]
        if defaulted_loans:
            result = {
                "status": "REJECTED",
                "message": (
                    "Applicant (or linked identity) has defaulted loans. "
                    "Cannot take new loans until cleared."
                ),
                "risk_score": 100,
                "rule_based_score": 100,
                "defaulted_count": len(defaulted_loans),
            }
            result.update(self._ml_fields(requested_amount, 0, 0, 1))
            return result

        # --------------------------------------------------------------
        # 6. CALCULATE ACTIVE DEBT
        # --------------------------------------------------------------
        active_loans = [l for l in all_loans if l["status"] == "active"]
        total_active_debt = round(
            sum(float(l["amount"]) for l in active_loans), 2
        )
        
        # IMPORTANT: Include the CURRENT bank in the unique banks set
        # This way, if customer has loans at ICICI and is applying at HDFC,
        # we correctly count it as 2 banks
        unique_banks = set(l.get("bank_id") for l in active_loans)
        unique_banks.add(bank_id)  # <-- Add current bank to the set
        num_banks = len(unique_banks)

        # --------------------------------------------------------------
        # 7. CROSS-BANK EXPOSURE -> ENHANCED DUE DILIGENCE (EDD)
        #    This check MUST come BEFORE debt burden check
        # --------------------------------------------------------------
        if num_banks >= 2:
            # Get actual bank names for the EDD alert
            existing_banks_names = []
            try:
                banks_response = self.supabase.table("banks").select("id, name").in_("id", list(unique_banks)).execute()
                existing_banks_names = [b["name"] for b in banks_response.data]
            except Exception as e:
                print(f"Error fetching bank names: {e}")
                existing_banks_names = [f"Bank {bid}" for bid in unique_banks]

            result = {
                "status": "ESCALATE",
                "message": f"CROSS-BANK EXPOSURE DETECTED: Applicant has active loans at {num_banks} different banks ({', '.join(existing_banks_names)}). Enhanced Due Diligence (EDD) required.",
                "risk_score": 85,
                "rule_based_score": 85,
                "requires_review": True,
                "requires_edd": True,
                "existing_banks": existing_banks_names,
                "total_existing_debt": total_active_debt,
            }
            result.update(
                self._ml_fields(
                    requested_amount, total_active_debt, len(active_loans), num_banks
                )
            )
            return result

        # --------------------------------------------------------------
        # 8. DEBT BURDEN TOO HIGH
        # --------------------------------------------------------------
        if total_active_debt + requested_amount > self.DEBT_THRESHOLD:
            result = {
                "status": "ESCALATE",
                "message": (
                    f"Total debt burden too high. Existing: ₹{round(total_active_debt):,}, "
                    f"Requested: ₹{round(requested_amount):,}"
                ),
                "risk_score": 75,
                "rule_based_score": 75,
                "requires_review": True,
                "total_existing_debt": total_active_debt,
            }
            result.update(
                self._ml_fields(
                    requested_amount, total_active_debt, len(active_loans), num_banks
                )
            )
            return result

        # --------------------------------------------------------------
        # 9. TOO MANY ACTIVE LOANS
        # --------------------------------------------------------------
        if len(active_loans) >= self.MAX_ACTIVE_LOANS:
            result = {
                "status": "ESCALATE",
                "message": (
                    f"Applicant (or linked identities) already has {len(active_loans)} "
                    f"active loans. High risk of over-leveraging."
                ),
                "risk_score": 80,
                "rule_based_score": 80,
                "requires_review": True,
                "total_existing_debt": total_active_debt,
            }
            result.update(
                self._ml_fields(
                    requested_amount, total_active_debt, len(active_loans), num_banks
                )
            )
            return result

        # --------------------------------------------------------------
        # 10. RULE-BASED SCORE
        # --------------------------------------------------------------
        debt_ratio = (
            (total_active_debt + requested_amount) / self.DEBT_THRESHOLD
        )
        rule_based_score = min(100, int(debt_ratio * 50))

        if len(matched_applicant_ids) > 1:
            rule_based_score = min(100, rule_based_score + 20)

        # --------------------------------------------------------------
        # 11. ML SCORE + HYBRID COMBINATION
        # --------------------------------------------------------------
        ml_fields = self._ml_fields(
            requested_amount, total_active_debt, len(active_loans), num_banks
        )

        combined_score = rule_based_score
        if ml_fields["ml_available"]:
            combined_score = min(
                100,
                int((rule_based_score * 0.6) + (ml_fields["ml_risk_score"] * 0.4)),
            )

        return {
            "status": "CLEAR",
            "message": "Loan approved",
            "risk_score": combined_score,
            "rule_based_score": rule_based_score,
            "ml_risk_score": ml_fields["ml_risk_score"],
            "ml_default_probability": ml_fields["default_probability"],
            "ml_risk_category": ml_fields["risk_category"],
            "ml_available": ml_fields["ml_available"],
            "total_existing_debt": total_active_debt,
            "active_loan_count": len(active_loans),
            "linked_identities_count": len(matched_applicant_ids),
        }

    def _check_identity_cluster(
        self, hashed_national_id, hashed_phone, hashed_email, hashed_pan
    ):
        checks = [
            (hashed_phone, "phone number"),
            (hashed_email, "email address"),
            (hashed_pan, "PAN card"),
        ]

        for value, label in checks:
            if not value:
                continue

            matches = (
                self.supabase.table("identity_clusters")
                .select("*")
                .eq(
                    {
                        "phone number": "phone_hash",
                        "email address": "email_hash",
                        "PAN card": "pan_hash",
                    }[label],
                    value,
                )
                .execute()
            )

            for match in matches.data:
                previous_id = match.get("hashed_national_id")
                if previous_id and previous_id != hashed_national_id:
                    return {
                        "suspicious": True,
                        "match_type": label,
                        "previous_national_id_hash": previous_id[:16] + "...",
                    }

        return None

    def _find_applicants_by_secondary_identifiers(
        self, hashed_phone, hashed_email, hashed_pan
    ):
        matched_ids = set()
        checks = [
            ("phone_hash", hashed_phone),
            ("email_hash", hashed_email),
            ("pan_hash", hashed_pan),
        ]

        for column, value in checks:
            if not value:
                continue
            matches = (
                self.supabase.table("applicants")
                .select("id")
                .eq(column, value)
                .execute()
            )
            for match in matches.data:
                matched_ids.add(match["id"])

        return matched_ids

    def _create_identity_cluster(
        self, hashed_national_id, hashed_phone, hashed_email, hashed_pan
    ):
        self.supabase.table("identity_clusters").insert(
            {
                "cluster_id": str(uuid.uuid4()),
                "hashed_national_id": hashed_national_id,
                "phone_hash": hashed_phone,
                "email_hash": hashed_email,
                "pan_hash": hashed_pan,
            }
        ).execute()

    def create_escalation_review(
        self, applicant_id, bank_id, requested_amount, visit_date, reason
    ):
        response = (
            self.supabase.table("central_reviews")
            .insert(
                {
                    "applicant_id": applicant_id,
                    "reviewing_bank_id": bank_id,
                    "new_loan_requested_amount": requested_amount,
                    "visit_date": visit_date,
                    "reason_for_loan": reason,
                    "status": "pending",
                }
            )
            .execute()
        )
        return response.data[0]["id"] if response.data else None