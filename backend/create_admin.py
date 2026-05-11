"""
Script para crear un usuario administrador
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from auth import get_password_hash
from models import User
from datetime import datetime, timezone

# Database setup
engine = create_engine('sqlite:///./hsk_learning.db')
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
db = SessionLocal()

try:
    # Check if admin already exists
    existing_admin = db.query(User).filter(User.username == "admin").first()
    if existing_admin:
        print("❌ Usuario 'admin' ya existe")
        print(f"   Role actual: {existing_admin.role}")
        
        # Upgrade if not admin
        if existing_admin.role != "admin":
            existing_admin.role = "admin"
            db.commit()
            print("✅ Usuario actualizado a ADMIN")
        db.close()
        exit(0)
    
    # Create admin user
    admin_user = User(
        username="admin",
        email="admin@hanyu.com",
        hashed_password=get_password_hash("admin123"),
        role="admin",
        is_active=True,
        created_at=datetime.now(timezone.utc)
    )
    db.add(admin_user)
    db.commit()
    
    print("✅ Usuario ADMIN creado exitosamente!")
    print("\n🔐 Credenciales de administrador:")
    print("   Usuario: admin")
    print("   Email: admin@hanyu.com")
    print("   Contraseña: admin123")
    print("\n⚠️  IMPORTANTE: Cambia la contraseña después del primer login")
    
except Exception as e:
    print(f"❌ Error: {e}")
    db.rollback()
finally:
    db.close()
