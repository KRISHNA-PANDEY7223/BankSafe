from passlib.context import CryptContext
from app.database import get_supabase

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def fix_user_passwords():
    supabase = get_supabase()
    
    # Generate correct hash for "password123"
    correct_hash = pwd_context.hash("password123")
    print(f"Generated hash for 'password123': {correct_hash}")
    
    # Update all users with the correct password hash
    users_to_update = ['hdfc_officer', 'icici_officer', 'central_admin']
    
    for username in users_to_update:
        try:
            response = supabase.table("users").update({
                "password_hash": correct_hash
            }).eq("username", username).execute()
            
            if response.data:
                print(f"✓ Updated password for {username}")
            else:
                print(f"✗ User {username} not found")
        except Exception as e:
            print(f"✗ Error updating {username}: {e}")
    
    print("\nAll passwords have been updated to: password123")

if __name__ == "__main__":
    fix_user_passwords()