from fastapi import APIRouter, HTTPException, Header
from pydantic import BaseModel
from typing import Optional
from app.services.dependency_analyzer import DependencyAnalyzer
from app.services.priority_suggester import PrioritySuggester
from app.services.resource_allocator import ResourceAllocator
import os

router = APIRouter()


class TileInput(BaseModel):
    id: str
    title: str
    status: str
    priority: int
    assignee_id: Optional[str] = None
    position_x: float = 0
    position_y: float = 0


class DependencyInput(BaseModel):
    id: str
    source_tile_id: str
    target_tile_id: str
    type: str


class AnalysisRequest(BaseModel):
    project_id: str
    tiles: list[TileInput]
    dependencies: list[DependencyInput]


class Suggestion(BaseModel):
    id: str
    project_id: str
    type: str
    tile_id: Optional[str] = None
    message: str
    data: dict


class AnalysisResponse(BaseModel):
    suggestions: list[Suggestion]


@router.post("/analyze", response_model=AnalysisResponse)
async def analyze_project(
    request: AnalysisRequest,
    authorization: Optional[str] = Header(None)
):
    api_key = os.getenv("AI_ENGINE_API_KEY", "dev-ai-engine-key")

    if authorization:
        token = authorization.replace("Bearer ", "")
        if token != api_key:
            raise HTTPException(status_code=401, detail="Invalid API key")

    if not request.tiles:
        return AnalysisResponse(suggestions=[])

    suggestions = []

    dep_analyzer = DependencyAnalyzer()
    dep_suggestions = dep_analyzer.analyze(request.tiles, request.dependencies)
    suggestions.extend(dep_suggestions)

    priority_suggester = PrioritySuggester()
    priority_suggestions = priority_suggester.suggest(request.tiles, request.dependencies)
    suggestions.extend(priority_suggestions)

    if any(t.assignee_id for t in request.tiles):
        resource_allocator = ResourceAllocator()
        resource_suggestions = resource_allocator.suggest(request.tiles)
        suggestions.extend(resource_suggestions)

    return AnalysisResponse(suggestions=suggestions)


@router.get("/suggest/{project_id}")
async def get_suggestions(
    project_id: str,
    authorization: Optional[str] = Header(None)
):
    return AnalysisResponse(suggestions=[])
