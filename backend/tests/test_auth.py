"""
Comprehensive tests for authentication system with OTP verification
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from datetime import datetime, timedelta

from app.main import app
from app.database.session import Base, get_db
from app.models.models import User
from app.services.auth_service import hash_password, generate_otp


# Test database setup
SQLALCHEMY_DATABASE_URL = "sqlite:///./test_wildguard.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db

client = TestClient(app)


@pytest.fixture(scope="function")
def setup_db():
    """Create test database before each test, drop after"""
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


class TestRegistration:
    """Test user registration with OTP"""
    
    def test_register_regular_user_requires_otp(self, setup_db):
        """Regular user registration should require OTP"""
        response = client.post("/api/auth/register", json={
            "username": "testuser",
            "email": "[email protected]",
            "password": "testpass123"
        })
        
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["requires_otp"] is True
        assert "verification code" in data["message"].lower()
    
    def test_register_admin_no_otp_required(self, setup_db):
        """Admin email should bypass OTP verification"""
        response = client.post("/api/auth/register", json={
            "username": "admin",
            "email": "[email protected]",
            "password": "adminpass"
        })
        
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["requires_otp"] is False
        assert "admin" in data["message"].lower()
    
    def test_register_duplicate_username(self, setup_db):
        """Cannot register with existing username"""
        # First registration
        client.post("/api/auth/register", json={
            "username": "testuser",
            "email": "[email protected]",
            "password": "pass123"
        })
        
        # Duplicate registration
        response = client.post("/api/auth/register", json={
            "username": "testuser",
            "email": "[email protected]",
            "password": "pass456"
        })
        
        assert response.status_code == 400
        assert "already exists" in response.json()["detail"].lower()
    
    def test_register_duplicate_email(self, setup_db):
        """Cannot register with existing email"""
        # First registration
        client.post("/api/auth/register", json={
            "username": "user1",
            "email": "[email protected]",
            "password": "pass123"
        })
        
        # Duplicate email
        response = client.post("/api/auth/register", json={
            "username": "user2",
            "email": "[email protected]",
            "password": "pass456"
        })
        
        assert response.status_code == 400
        assert "already registered" in response.json()["detail"].lower()
    
    def test_register_invalid_email(self, setup_db):
        """Registration with invalid email should fail"""
        response = client.post("/api/auth/register", json={
            "username": "testuser",
            "email": "not-an-email",
            "password": "pass123"
        })
        
        assert response.status_code == 422  # Validation error


class TestOTPVerification:
    """Test OTP verification flow"""
    
    def test_verify_otp_success(self, setup_db):
        """Valid OTP should verify user"""
        # Register user
        client.post("/api/auth/register", json={
            "username": "testuser",
            "email": "[email protected]",
            "password": "pass123"
        })
        
        # Get OTP from database (simulating email)
        db = TestingSessionLocal()
        user = db.query(User).filter(User.username == "testuser").first()
        otp = user.otp
        db.close()
        
        # Verify OTP
        response = client.post("/api/auth/verify-otp", json={
            "username": "testuser",
            "otp": otp
        })
        
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert "verified" in data["message"].lower()
    
    def test_verify_otp_invalid_code(self, setup_db):
        """Invalid OTP should fail verification"""
        # Register user
        client.post("/api/auth/register", json={
            "username": "testuser",
            "email": "[email protected]",
            "password": "pass123"
        })
        
        # Try invalid OTP
        response = client.post("/api/auth/verify-otp", json={
            "username": "testuser",
            "otp": "000000"
        })
        
        assert response.status_code == 400
        assert "invalid" in response.json()["detail"].lower()
    
    def test_verify_otp_expired(self, setup_db):
        """Expired OTP should fail verification"""
        # Register user
        client.post("/api/auth/register", json={
            "username": "testuser",
            "email": "[email protected]",
            "password": "pass123"
        })
        
        # Expire OTP by backdating timestamp
        db = TestingSessionLocal()
        user = db.query(User).filter(User.username == "testuser").first()
        user.otp_created_at = datetime.utcnow() - timedelta(minutes=15)
        otp = user.otp
        db.commit()
        db.close()
        
        # Try expired OTP
        response = client.post("/api/auth/verify-otp", json={
            "username": "testuser",
            "otp": otp
        })
        
        assert response.status_code == 400
        assert "expired" in response.json()["detail"].lower()
    
    def test_verify_otp_user_not_found(self, setup_db):
        """OTP verification for non-existent user should fail"""
        response = client.post("/api/auth/verify-otp", json={
            "username": "nonexistent",
            "otp": "123456"
        })
        
        assert response.status_code == 400
        assert "not found" in response.json()["detail"].lower()


class TestLogin:
    """Test login functionality"""
    
    def test_login_success_admin(self, setup_db):
        """Admin can login immediately after registration"""
        # Register admin
        client.post("/api/auth/register", json={
            "username": "admin",
            "email": "[email protected]",
            "password": "adminpass"
        })
        
        # Login
        response = client.post("/api/auth/login", data={
            "username": "admin",
            "password": "adminpass"
        })
        
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"
        assert data["username"] == "admin"
        assert data["email"] == "[email protected]"
    
    def test_login_success_verified_user(self, setup_db):
        """Verified user can login"""
        # Register and verify user
        client.post("/api/auth/register", json={
            "username": "testuser",
            "email": "[email protected]",
            "password": "pass123"
        })
        
        # Get and verify OTP
        db = TestingSessionLocal()
        user = db.query(User).filter(User.username == "testuser").first()
        otp = user.otp
        db.close()
        
        client.post("/api/auth/verify-otp", json={
            "username": "testuser",
            "otp": otp
        })
        
        # Login
        response = client.post("/api/auth/login", data={
            "username": "testuser",
            "password": "pass123"
        })
        
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
    
    def test_login_unverified_user_fails(self, setup_db):
        """Unverified user cannot login"""
        # Register but don't verify
        client.post("/api/auth/register", json={
            "username": "testuser",
            "email": "[email protected]",
            "password": "pass123"
        })
        
        # Try login
        response = client.post("/api/auth/login", data={
            "username": "testuser",
            "password": "pass123"
        })
        
        assert response.status_code == 401
        assert "not verified" in response.json()["detail"].lower()
    
    def test_login_wrong_password(self, setup_db):
        """Login with wrong password should fail"""
        # Register admin
        client.post("/api/auth/register", json={
            "username": "admin",
            "email": "[email protected]",
            "password": "adminpass"
        })
        
        # Try wrong password
        response = client.post("/api/auth/login", data={
            "username": "admin",
            "password": "wrongpass"
        })
        
        assert response.status_code == 401
    
    def test_login_nonexistent_user(self, setup_db):
        """Login with non-existent user should fail"""
        response = client.post("/api/auth/login", data={
            "username": "ghost",
            "password": "anypass"
        })
        
        assert response.status_code == 401


class TestResendOTP:
    """Test OTP resend functionality"""
    
    def test_resend_otp_success(self, setup_db):
        """Resend OTP should generate new code"""
        # Register user
        client.post("/api/auth/register", json={
            "username": "testuser",
            "email": "[email protected]",
            "password": "pass123"
        })
        
        # Get original OTP
        db = TestingSessionLocal()
        user = db.query(User).filter(User.username == "testuser").first()
        original_otp = user.otp
        db.close()
        
        # Resend OTP
        response = client.post("/api/auth/resend-otp", json={
            "username": "testuser"
        })
        
        assert response.status_code == 200
        
        # Check new OTP is different
        db = TestingSessionLocal()
        user = db.query(User).filter(User.username == "testuser").first()
        new_otp = user.otp
        db.close()
        
        assert new_otp != original_otp
    
    def test_resend_otp_verified_user_fails(self, setup_db):
        """Cannot resend OTP for already verified user"""
        # Register admin (pre-verified)
        client.post("/api/auth/register", json={
            "username": "admin",
            "email": "[email protected]",
            "password": "adminpass"
        })
        
        # Try resend OTP
        response = client.post("/api/auth/resend-otp", json={
            "username": "admin"
        })
        
        assert response.status_code == 400
        assert "already verified" in response.json()["detail"].lower()


class TestProtectedEndpoints:
    """Test JWT authentication on protected endpoints"""
    
    def test_get_me_authenticated(self, setup_db):
        """Authenticated user can access /me endpoint"""
        # Register and login
        client.post("/api/auth/register", json={
            "username": "admin",
            "email": "[email protected]",
            "password": "adminpass"
        })
        
        login_response = client.post("/api/auth/login", data={
            "username": "admin",
            "password": "adminpass"
        })
        
        token = login_response.json()["access_token"]
        
        # Access protected endpoint
        response = client.get("/api/auth/me", headers={
            "Authorization": f"Bearer {token}"
        })
        
        assert response.status_code == 200
        data = response.json()
        assert data["username"] == "admin"
        assert data["email"] == "[email protected]"
        assert data["is_verified"] is True
    
    def test_get_me_unauthenticated(self, setup_db):
        """Unauthenticated request should fail"""
        response = client.get("/api/auth/me")
        
        assert response.status_code == 401


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
