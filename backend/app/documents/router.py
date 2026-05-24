from fastapi import APIRouter, Depends
from app.auth.utils import get_current_user
from app.models.schemas import IndexStatusResponse, IndexResponse, DocumentInfo
from app.documents.service import list_documents, reindex_all, get_status
from typing import List

router = APIRouter(prefix="/api/documents", tags=["documents"])


@router.get("", response_model=List[DocumentInfo])
def get_documents(_: str = Depends(get_current_user)):
    return list_documents()


@router.post("/index", response_model=IndexResponse)
def trigger_index(_: str = Depends(get_current_user)):
    return reindex_all()


@router.get("/status", response_model=IndexStatusResponse)
def indexing_status(_: str = Depends(get_current_user)):
    return get_status()
