"""
Admin endpoints - only accessible by admin users
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime, timedelta, timezone
from pydantic import BaseModel

from database import get_db
from models import User, LearnedWord
from auth import get_current_active_user

router = APIRouter(prefix="/api/admin", tags=["admin"])

# Schemas
class UserStats(BaseModel):
    id: int
    username: str
    email: str
    role: str
    is_active: bool
    created_at: datetime
    subscription_expires: datetime | None
    total_words: int
    
    class Config:
        from_attributes = True

class UpdateUserRole(BaseModel):
    role: str  # "free", "premium", "admin"
    subscription_days: int | None = None

# Admin dependency
def require_admin(current_user: User = Depends(get_current_active_user)) -> User:
    """Require admin role for this endpoint"""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="Admin access required"
        )
    return current_user

@router.get("/users", response_model=List[UserStats])
async def get_all_users(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    """Get all users with their statistics (admin only)"""
    users = db.query(User).all()
    
    user_stats = []
    for user in users:
        total_words = db.query(LearnedWord).filter(LearnedWord.user_id == user.id).count()
        user_stats.append(UserStats(
            id=user.id,
            username=user.username,
            email=user.email,
            role=user.role,
            is_active=user.is_active,
            created_at=user.created_at,
            subscription_expires=user.subscription_expires,
            total_words=total_words
        ))
    
    return user_stats

@router.put("/users/{user_id}/role")
async def update_user_role(
    user_id: int,
    update_data: UpdateUserRole,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    """Update a user's role and subscription (admin only)"""
    if update_data.role not in ["free", "premium", "admin"]:
        raise HTTPException(status_code=400, detail="Invalid role")
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Prevent self-demotion from admin
    if admin.id == user_id and update_data.role != "admin":
        raise HTTPException(
            status_code=400,
            detail="Cannot demote yourself from admin"
        )
    
    user.role = update_data.role
    
    # Set subscription expiry for premium users
    if update_data.role == "premium" and update_data.subscription_days:
        user.subscription_expires = datetime.now(timezone.utc) + timedelta(days=update_data.subscription_days)
    elif update_data.role == "free":
        user.subscription_expires = None
    
    db.commit()
    db.refresh(user)
    
    return {
        "message": f"User {user.username} updated to {update_data.role}",
        "user": {
            "id": user.id,
            "username": user.username,
            "role": user.role,
            "subscription_expires": user.subscription_expires
        }
    }

@router.put("/users/{user_id}/toggle-active")
async def toggle_user_active(
    user_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    """Activate or deactivate a user (admin only)"""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Prevent self-deactivation
    if admin.id == user_id:
        raise HTTPException(
            status_code=400,
            detail="Cannot deactivate your own account"
        )
    
    user.is_active = not user.is_active
    db.commit()
    db.refresh(user)
    
    return {
        "message": f"User {user.username} {'activated' if user.is_active else 'deactivated'}",
        "is_active": user.is_active
    }

@router.get("/stats")
async def get_platform_stats(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    """Get platform-wide statistics (admin only)"""
    total_users = db.query(User).count()
    free_users = db.query(User).filter(User.role == "free").count()
    premium_users = db.query(User).filter(User.role == "premium").count()
    admin_users = db.query(User).filter(User.role == "admin").count()
    active_users = db.query(User).filter(User.is_active == True).count()
    total_words_learned = db.query(LearnedWord).count()
    
    return {
        "users": {
            "total": total_users,
            "free": free_users,
            "premium": premium_users,
            "admin": admin_users,
            "active": active_users
        },
        "platform": {
            "total_words_learned": total_words_learned,
            "avg_words_per_user": total_words_learned / total_users if total_users > 0 else 0
        }
    }
