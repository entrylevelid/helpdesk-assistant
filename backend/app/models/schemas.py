from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from enum import Enum


class InteractionMode(str, Enum):
    documentation = "documentation"
    troubleshooting = "troubleshooting"
    quick_command = "quick_command"


class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class ChatRequest(BaseModel):
    message: str
    session_id: str
    mode: InteractionMode = InteractionMode.documentation


class ChatMessage(BaseModel):
    id: Optional[str] = None
    session_id: str
    role: str
    message: str
    mode: str
    timestamp: datetime


class ChatResponse(BaseModel):
    answer: str
    session_id: str
    mode: str
    sources: List[str] = []


class DocumentInfo(BaseModel):
    file_name: str
    file_path: str
    indexed_at: Optional[datetime] = None
    chunk_count: int = 0
    status: str = "indexed"


class IndexStatusResponse(BaseModel):
    status: str
    total_documents: int
    last_sync: Optional[datetime] = None
    documents: List[DocumentInfo] = []


class IndexResponse(BaseModel):
    message: str
    indexed_count: int
    failed_count: int
