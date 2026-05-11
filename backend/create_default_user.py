"""
Script to create default user for the app
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from auth import get_password_hash
from models import User, Base

# Database setup
engine = create_engine('sqlite:///./hsk_learning.db')

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
db = SessionLocal()

try:
    # Check if user already exists
    existing_user = db.query(User).filter(User.username == "default").first()
    if existing_user:
        print("✅ Usuario 'default' ya existe")
        db.close()
        exit(0)
    
    # Create default user
    default_user = User(
        username="default",
        email="default@app.com",
        hashed_password=get_password_hash("default123"),
        role="free",
        is_active=True
    )
    db.add(default_user)
    
    db.commit()
    
    print("✅ Usuario 'default' creado exitosamente")
    print("\n   Usuario: default")
    print("   Email: default@app.com")
    print("   Contraseña: default123")
    
except Exception as e:
    print(f"❌ Error: {e}")
    db.rollback()
finally:
    db.close()
