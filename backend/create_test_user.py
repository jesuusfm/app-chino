"""
Script para crear usuario de prueba
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from auth import get_password_hash
from models import User, Base
from datetime import datetime, timedelta, timezone

# Database setup
engine = create_engine('sqlite:///./hsk_learning.db')
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
db = SessionLocal()

try:
    # Check if user already exists
    existing_user = db.query(User).filter(User.username == "test").first()
    if existing_user:
        print("❌ Usuario 'test' ya existe")
        db.close()
        exit(0)
    
    # Create test user (free)
    test_user = User(
        username="test",
        email="test@test.com",
        hashed_password=get_password_hash("test123"),
        role="free",
        is_active=True
    )
    db.add(test_user)
    
    # Create premium test user
    existing_premium = db.query(User).filter(User.username == "premium").first()
    if not existing_premium:
        premium_user = User(
            username="premium",
            email="premium@test.com",
            hashed_password=get_password_hash("premium123"),
            role="premium",
            is_active=True,
            subscription_expires=datetime.now(timezone.utc) + timedelta(days=365)
        )
        db.add(premium_user)
    
    db.commit()
    
    print("✅ Usuarios de prueba creados:")
    print("\n🆓 Usuario FREE:")
    print("   Usuario: test")
    print("   Email: test@test.com")
    print("   Contraseña: test123")
    
    print("\n⭐ Usuario PREMIUM:")
    print("   Usuario: premium")
    print("   Email: premium@test.com")
    print("   Contraseña: premium123")
    print("   Expira: en 1 año")
    
except Exception as e:
    print(f"❌ Error: {e}")
    db.rollback()
finally:
    db.close()
