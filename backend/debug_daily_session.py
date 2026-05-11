import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from database import SessionLocal
from routers.packages import get_daily_session
from models import User
from fastapi import HTTPException

db = SessionLocal()
try:
    users = db.query(User).all()
    print("All users in DB:", [repr(u.username) for u in users])
    
    print("Testing get_daily_session for user 'test' and package 1...")
    result = get_daily_session(package_id=1, username="test", db=db)
    print("Success!")
    print(result)
except HTTPException as e:
    print(f"HTTPException: {e.status_code} - {e.detail}")
except Exception as e:
    print(f"Exception: {e}")
    import traceback
    traceback.print_exc()
finally:
    db.close()
