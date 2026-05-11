"""
Inicializar base de datos con todas las tablas
"""
from database import engine, Base
from models import User, LearnedWord, Attempt

print("Creando tablas...")
Base.metadata.create_all(bind=engine)
print("✅ Tablas creadas exitosamente!")
