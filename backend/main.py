from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
from routers import learning, ai_helper, auth_router, admin_router, recognition_router, collections
from routers import packages as packages_router

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="HSK Learning API", version="1.0.0")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(packages_router.router, prefix="/api", tags=["packages"])
app.include_router(collections.router, tags=["collections"])
app.include_router(auth_router.router, prefix="/api/auth", tags=["authentication"])
app.include_router(learning.router, prefix="/api", tags=["learning"])
app.include_router(ai_helper.router, prefix="/api", tags=["ai"])
app.include_router(recognition_router.router, prefix="/api")
app.include_router(admin_router.router)

@app.get("/")
async def root():
    return {"message": "HSK Learning API", "version": "1.0.0"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
