from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import bank_routes, loan_routes, central_routes
from app.routers import bank_routes, loan_routes, central_routes, list_routes
from app.routers import bank_routes, loan_routes, central_routes, list_routes, dispute_routes

# Initialize the FastAPI app
app = FastAPI(
    title="BankSafe API",
    description="Secure Inter-Bank Fraud Prevention Network",
    version="1.0.0"
)

# CORS Middleware (Crucial: Allows your frontend to talk to this backend)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, change this to your specific frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Connect the Routers (API Endpoints)
app.include_router(bank_routes.router, prefix="/api/banks", tags=["Banks & Auth"])
app.include_router(loan_routes.router, prefix="/api/loans", tags=["Loan Processing"])
app.include_router(central_routes.router, prefix="/api/central", tags=["Central Bank"])
app.include_router(list_routes.router, prefix="/api/lists", tags=["Whitelist & Blacklist"])
app.include_router(dispute_routes.router, prefix="/api/disputes", tags=["Dispute Resolution"])

# Root Endpoint
@app.get("/")
def root():
    return {
        "message": "Welcome to BankSafe - Secure Inter-Bank Fraud Prevention Network",
        "status": "Active",
        "docs": "/docs"
    }

# Health Check Endpoint
@app.get("/health")
def health_check():
    return {"status": "healthy"}