import hashlib

class HashService:
    @staticmethod
    def hash_value(value: str) -> str:
        """Generic hash function for any string value"""
        if not value:
            return None
        return hashlib.sha256(value.strip().lower().encode()).hexdigest()
    
    @staticmethod
    def hash_national_id(national_id: str) -> str:
        """Hash the national ID using SHA-256"""
        return HashService.hash_value(national_id)
    
    @staticmethod
    def hash_phone(phone: str) -> str:
        """Hash phone number"""
        return HashService.hash_value(phone)
    
    @staticmethod
    def hash_email(email: str) -> str:
        """Hash email address"""
        return HashService.hash_value(email)
    
    @staticmethod
    def hash_pan(pan: str) -> str:
        """Hash PAN card number"""
        return HashService.hash_value(pan)
    
    @staticmethod
    def hash_address(address: str) -> str:
        """Hash physical address"""
        return HashService.hash_value(address)