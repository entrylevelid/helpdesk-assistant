import os
from datetime import datetime
from pathlib import Path
from typing import List

from app.config import settings
from app.models.schemas import DocumentInfo, IndexStatusResponse, IndexResponse
from app.documents.processor import scan_knowledge_base, extract_text
from app.rag.pipeline import index_document, get_collection_stats

_index_registry: dict[str, DocumentInfo] = {}
_last_sync: datetime | None = None


def _index_file(file_path: str) -> DocumentInfo:
    file_name = Path(file_path).name
    text = extract_text(file_path)
    if text is None:
        return DocumentInfo(file_name=file_name, file_path=file_path,
                            indexed_at=datetime.utcnow(), chunk_count=0, status="failed")
    try:
        chunk_count = index_document(file_name, text)
        return DocumentInfo(file_name=file_name, file_path=file_path,
                            indexed_at=datetime.utcnow(), chunk_count=chunk_count, status="indexed")
    except Exception as e:
        print(f"[INDEX ERROR] {file_name}: {e}")
        return DocumentInfo(file_name=file_name, file_path=file_path,
                            indexed_at=datetime.utcnow(), chunk_count=0, status="failed")


def _do_index_all() -> IndexResponse:
    """Force re-index all documents (clears old chunks first via index_document)."""
    global _last_sync
    files = scan_knowledge_base(settings.knowledge_base_path)
    indexed = 0
    failed = 0
    for file_path in files:
        info = _index_file(file_path)
        _index_registry[info.file_name] = info
        if info.status == "indexed":
            indexed += 1
        else:
            failed += 1
    _last_sync = datetime.utcnow()
    return IndexResponse(message="Indexing selesai", indexed_count=indexed, failed_count=failed)


def startup_index():
    """Index only files not yet present in ChromaDB; skip already-indexed files."""
    global _last_sync
    from app.rag.pipeline import _get_collection

    files = scan_knowledge_base(settings.knowledge_base_path)
    if not files:
        print("[STARTUP] No documents found in knowledge_base/")
        _last_sync = datetime.utcnow()
        return

    collection = _get_collection()
    new_files = []

    for file_path in files:
        file_name = Path(file_path).name
        try:
            existing = collection.get(where={"file_name": file_name})
            if existing["ids"]:
                _index_registry[file_name] = DocumentInfo(
                    file_name=file_name,
                    file_path=file_path,
                    indexed_at=None,
                    chunk_count=len(existing["ids"]),
                    status="indexed",
                )
            else:
                new_files.append(file_path)
        except Exception:
            new_files.append(file_path)

    _last_sync = datetime.utcnow()

    if not new_files:
        print(f"[STARTUP] All {len(files)} doc(s) already indexed, skipping.")
        return

    print(f"[STARTUP] Indexing {len(new_files)} new doc(s)...")
    indexed = 0
    failed = 0
    for file_path in new_files:
        info = _index_file(file_path)
        _index_registry[info.file_name] = info
        if info.status == "indexed":
            indexed += 1
        else:
            failed += 1
    _last_sync = datetime.utcnow()
    print(f"[STARTUP] Indexed {indexed}, failed {failed}")


def reindex_all() -> IndexResponse:
    return _do_index_all()


def list_documents() -> List[DocumentInfo]:
    files = scan_knowledge_base(settings.knowledge_base_path)
    result = []
    for file_path in files:
        file_name = Path(file_path).name
        if file_name in _index_registry:
            result.append(_index_registry[file_name])
        else:
            result.append(DocumentInfo(file_name=file_name, file_path=file_path, status="not_indexed"))
    return result


def get_status() -> IndexStatusResponse:
    docs = list_documents()
    return IndexStatusResponse(
        status="ready",
        total_documents=len(docs),
        last_sync=_last_sync,
        documents=docs,
    )
