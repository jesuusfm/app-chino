"""
Actualizar usuario a premium directamente en la base de datos
"""
from sqlalchemy import create_engine, update
from sqlalchemy.orm import sessionmaker
from models import User
from datetime import datetime, timedelta, timezone

# Database setup
engine = create_engine('sqlite:///./hsk_learning.db')
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
db = SessionLocal()

try:
    # Buscar usuario test
    user = db.query(User).filter(User.username == "test").first()
    
    if user:
        # Actualizar a premium
        user.role = "premium"
        user.subscription_expires = datetime.now(timezone.utc) + timedelta(days=365)
        db.commit()
        
        print(f"✅ Usuario '{user.username}' actualizado a PREMIUM")
        print(f"   Email: {user.email}")
        print(f"   Role: {user.role}")
        print(f"   Expira: {user.subscription_expires.strftime('%Y-%m-%d')}")
    else:
        print("❌ Usuario 'test' no encontrado")
        
except Exception as e:
    print(f"❌ Error: {e}")
    db.rollback()
finally:
    db.close()
