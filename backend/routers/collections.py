from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from database import get_db
from models import VocabCollection, CollectionWord, User
from pydantic import BaseModel
from auth import get_current_active_user

router = APIRouter(prefix="/api/collections", tags=["collections"])

# Schemas
class CollectionWordCreate(BaseModel):
    word_simplified: str
    word_pinyin: str
    word_meaning: str
    hsk_level: str = None

class CollectionWordResponse(BaseModel):
    id: int
    word_simplified: str
    word_pinyin: str
    word_meaning: str
    hsk_level: str = None
    added_at: datetime

    class Config:
        from_attributes = True

class CollectionCreate(BaseModel):
    name: str
    description: str = None

class CollectionResponse(BaseModel):
    id: int
    name: str
    description: str = None
    created_at: datetime
    word_count: int

    class Config:
        from_attributes = True

class CollectionDetailResponse(BaseModel):
    id: int
    name: str
    description: str = None
    created_at: datetime
    words: List[CollectionWordResponse]

    class Config:
        from_attributes = True

def get_or_create_user(db: Session, username: str):
    user = db.query(User).filter(User.username == username).first()
    if not user:
        user = User(username=username, email=f"{username}@example.com", hashed_password="dummy")
        db.add(user)
        db.commit()
        db.refresh(user)
    return user

@router.get("", response_model=List[CollectionResponse])
async def get_collections(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get all collections for a user"""
    collections = db.query(VocabCollection).filter(VocabCollection.user_id == current_user.id).all()
    
    return [
        CollectionResponse(
            id=col.id,
            name=col.name,
            description=col.description,
            created_at=col.created_at,
            word_count=len(col.words)
        )
        for col in collections
    ]

@router.post("", response_model=CollectionResponse)
async def create_collection(
    collection: CollectionCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Create a new collection"""
    new_collection = VocabCollection(
        user_id=current_user.id,
        name=collection.name,
        description=collection.description
    )
    db.add(new_collection)
    db.commit()
    db.refresh(new_collection)
    
    return CollectionResponse(
        id=new_collection.id,
        name=new_collection.name,
        description=new_collection.description,
        created_at=new_collection.created_at,
        word_count=0
    )

@router.get("/{collection_id}", response_model=CollectionDetailResponse)
async def get_collection(
    collection_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get a specific collection with all its words"""
    collection = db.query(VocabCollection).filter(
        VocabCollection.id == collection_id,
        VocabCollection.user_id == current_user.id
    ).first()
    
    if not collection:
        raise HTTPException(status_code=404, detail="Collection not found")
    
    return collection

@router.post("/{collection_id}/words", response_model=CollectionWordResponse)
async def add_word_to_collection(
    collection_id: int,
    word: CollectionWordCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Add a word to a collection"""
    collection = db.query(VocabCollection).filter(
        VocabCollection.id == collection_id,
        VocabCollection.user_id == current_user.id
    ).first()
    
    if not collection:
        raise HTTPException(status_code=404, detail="Collection not found")
    
    # Check if word already exists in this collection
    existing = db.query(CollectionWord).filter(
        CollectionWord.collection_id == collection_id,
        CollectionWord.word_simplified == word.word_simplified
    ).first()
    
    if existing:
        raise HTTPException(status_code=400, detail="Word already in collection")
    
    new_word = CollectionWord(
        collection_id=collection_id,
        word_simplified=word.word_simplified,
        word_pinyin=word.word_pinyin,
        word_meaning=word.word_meaning,
        hsk_level=word.hsk_level
    )
    db.add(new_word)
    db.commit()
    db.refresh(new_word)
    
    return new_word

@router.delete("/{collection_id}/words/{word_id}")
async def remove_word_from_collection(
    collection_id: int,
    word_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Remove a word from a collection"""
    collection = db.query(VocabCollection).filter(
        VocabCollection.id == collection_id,
        VocabCollection.user_id == current_user.id
    ).first()
    
    if not collection:
        raise HTTPException(status_code=404, detail="Collection not found")
    
    word = db.query(CollectionWord).filter(
        CollectionWord.id == word_id,
        CollectionWord.collection_id == collection_id
    ).first()
    
    if not word:
        raise HTTPException(status_code=404, detail="Word not found")
    
    db.delete(word)
    db.commit()
    
    return {"message": "Word removed successfully"}

@router.delete("/{collection_id}")
async def delete_collection(
    collection_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Delete a collection"""
    collection = db.query(VocabCollection).filter(
        VocabCollection.id == collection_id,
        VocabCollection.user_id == current_user.id
    ).first()
    
    if not collection:
        raise HTTPException(status_code=404, detail="Collection not found")
    
    db.delete(collection)
    db.commit()
    
    return {"message": "Collection deleted successfully"}

@router.put("/{collection_id}", response_model=CollectionResponse)
async def update_collection(
    collection_id: int,
    collection_data: CollectionCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Update collection name/description"""
    collection = db.query(VocabCollection).filter(
        VocabCollection.id == collection_id,
        VocabCollection.user_id == current_user.id
    ).first()
    
    if not collection:
        raise HTTPException(status_code=404, detail="Collection not found")
    
    collection.name = collection_data.name
    collection.description = collection_data.description
    db.commit()
    db.refresh(collection)
    
    return CollectionResponse(
        id=collection.id,
        name=collection.name,
        description=collection.description,
        created_at=collection.created_at,
        word_count=len(collection.words)
    )
