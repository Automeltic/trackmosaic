from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import analyze, health

app = FastAPI(
    title="TrackMosaic AI Engine",
    description="AI-powered dependency analysis and priority suggestions",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api", tags=["health"])
app.include_router(analyze.router, prefix="/api", tags=["analysis"])


@app.get("/")
async def root():
    return {
        "service": "TrackMosaic AI Engine",
        "version": "1.0.0",
        "status": "operational",
    }
