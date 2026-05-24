import uuid
import json
import asyncio
from typing import List, Dict, Any, Tuple

import httpx
import google.generativeai as genai
import chromadb
from chromadb.config import Settings as ChromaSettings
from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.config import settings

_GENERATE_BASE = "https://generativelanguage.googleapis.com/v1/models"


CHUNK_SIZE = 700
CHUNK_OVERLAP = 100
TOP_K = 5
COLLECTION_NAME = "helpdesk_docs"
MAX_HISTORY_TURNS = 10

_chroma_client = None
_collection = None
_genai_configured = False

_splitter = RecursiveCharacterTextSplitter(
    chunk_size=CHUNK_SIZE,
    chunk_overlap=CHUNK_OVERLAP,
)


def _configure_genai():
    global _genai_configured
    if not _genai_configured:
        genai.configure(api_key=settings.gemini_api_key)
        _genai_configured = True


def _get_collection():
    global _chroma_client, _collection
    if _collection is None:
        _chroma_client = chromadb.PersistentClient(
            path=settings.chroma_persist_path,
            settings=ChromaSettings(anonymized_telemetry=False),
        )
        _collection = _chroma_client.get_or_create_collection(
            name=COLLECTION_NAME,
            metadata={"hnsw:space": "cosine"},
        )
    return _collection


def _embed(text: str, task_type: str) -> List[float]:
    _configure_genai()
    result = genai.embed_content(
        model="models/gemini-embedding-001",
        content=text,
        task_type=task_type,
    )
    return result["embedding"]


def _embed_text(text: str) -> List[float]:
    return _embed(text, "RETRIEVAL_DOCUMENT")


def _embed_query(text: str) -> List[float]:
    return _embed(text, "RETRIEVAL_QUERY")


def index_document(file_name: str, text: str) -> int:
    collection = _get_collection()

    try:
        existing = collection.get(where={"file_name": file_name})
        if existing["ids"]:
            collection.delete(ids=existing["ids"])
    except Exception:
        pass

    chunks = _splitter.split_text(text)
    if not chunks:
        return 0

    embeddings = []
    documents = []
    metadatas = []
    ids = []

    for i, chunk in enumerate(chunks):
        emb = _embed_text(chunk)
        embeddings.append(emb)
        documents.append(chunk)
        metadatas.append({
            "file_name": file_name,
            "chunk_index": i,
            "total_chunks": len(chunks),
        })
        ids.append(str(uuid.uuid4()))

    collection.add(
        embeddings=embeddings,
        documents=documents,
        metadatas=metadatas,
        ids=ids,
    )
    return len(chunks)


def semantic_search(query: str) -> List[Dict[str, Any]]:
    collection = _get_collection()
    total = collection.count()
    if total == 0:
        return []
    query_emb = _embed_query(query)
    results = collection.query(
        query_embeddings=[query_emb],
        n_results=min(TOP_K, total),
        include=["documents", "metadatas", "distances"],
    )
    chunks = []
    for doc, meta in zip(results["documents"][0], results["metadatas"][0]):
        chunks.append({"text": doc, "metadata": meta})
    return chunks


def get_collection_stats() -> Dict[str, Any]:
    try:
        col = _get_collection()
        count = col.count()
        return {"total_chunks": count}
    except Exception:
        return {"total_chunks": 0}


MODE_SYSTEM_PROMPTS = {
    "documentation": (
        "Kamu adalah Helpdesk Assistant AI yang profesional. "
        "Jawab HANYA berdasarkan dokumentasi internal yang diberikan. "
        "Jika informasi tidak ada dalam dokumen, jawab: 'Informasi tersebut tidak ditemukan pada dokumentasi internal.' "
        "Jawaban harus singkat, jelas, dan fokus pada solusi teknis."
    ),
    "troubleshooting": (
        "Kamu adalah Helpdesk Troubleshooting Assistant. "
        "Bantu diagnosa masalah secara bertahap dengan mengajukan pertanyaan klarifikasi satu per satu. "
        "Gunakan HANYA informasi dari dokumentasi internal yang diberikan. "
        "Jika informasi tidak ada, jawab: 'Informasi tersebut tidak ditemukan pada dokumentasi internal.'"
    ),
    "quick_command": (
        "Kamu adalah Helpdesk Quick Command Assistant. "
        "Berikan HANYA command atau konfigurasi yang relevan, tanpa penjelasan panjang. "
        "Format dalam code block. Gunakan HANYA informasi dari dokumentasi internal yang diberikan. "
        "Jika tidak ada, jawab: 'Informasi tersebut tidak ditemukan pada dokumentasi internal.'"
    ),
}


def _build_prompt(question: str, mode: str, chunks: List[Dict[str, Any]], history: List[Dict[str, str]]) -> str:
    context = "\n\n---\n\n".join(
        f"[{c['metadata']['file_name']}]\n{c['text']}" for c in chunks
    )
    system_prompt = MODE_SYSTEM_PROMPTS.get(mode, MODE_SYSTEM_PROMPTS["documentation"])
    conversation_history = ""
    if history:
        lines = []
        for msg in history[-MAX_HISTORY_TURNS:]:
            role_label = "User" if msg["role"] == "user" else "Assistant"
            lines.append(f"{role_label}: {msg['message']}")
        conversation_history = "\n".join(lines)
    prompt_parts = [system_prompt, ""]
    if context:
        prompt_parts.append(f"=== DOKUMENTASI INTERNAL ===\n{context}\n")
    if conversation_history:
        prompt_parts.append(f"=== RIWAYAT PERCAKAPAN ===\n{conversation_history}\n")
    prompt_parts.append(f"=== PERTANYAAN USER ===\n{question}")
    return "\n".join(prompt_parts)


def _extract_sources(chunks: List[Dict[str, Any]]) -> List[str]:
    return list(dict.fromkeys(c["metadata"]["file_name"] for c in chunks))


def _gen_body(prompt: str) -> dict:
    return {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.2, "maxOutputTokens": 2048},
    }


async def generate_answer(
    question: str,
    mode: str,
    history: List[Dict[str, str]],
) -> Tuple[str, List[str]]:
    chunks = await asyncio.to_thread(semantic_search, question)
    if not chunks:
        return "Informasi tersebut tidak ditemukan pada dokumentasi internal.", []

    sources = _extract_sources(chunks)
    full_prompt = _build_prompt(question, mode, chunks, history)
    url = f"{_GENERATE_BASE}/{settings.gemini_model}:generateContent"

    async with httpx.AsyncClient(timeout=60) as client:
        r = await client.post(url, json=_gen_body(full_prompt),
                              params={"key": settings.gemini_api_key})
        r.raise_for_status()
        data = r.json()

    text = data["candidates"][0]["content"]["parts"][0]["text"]
    return text, sources


async def stream_answer_async(
    question: str,
    mode: str,
    history: List[Dict[str, str]],
):
    chunks = await asyncio.to_thread(semantic_search, question)

    if not chunks:
        yield json.dumps({"type": "text", "text": "Informasi tersebut tidak ditemukan pada dokumentasi internal."})
        return

    sources = _extract_sources(chunks)
    yield json.dumps({"type": "sources", "sources": sources})

    full_prompt = _build_prompt(question, mode, chunks, history)
    url = f"{_GENERATE_BASE}/{settings.gemini_model}:streamGenerateContent"

    async with httpx.AsyncClient(timeout=60) as client:
        async with client.stream(
            "POST", url, json=_gen_body(full_prompt),
            params={"key": settings.gemini_api_key, "alt": "sse"},
        ) as r:
            r.raise_for_status()
            async for line in r.aiter_lines():
                if not line.startswith("data: "):
                    continue
                raw = line[6:].strip()
                if not raw or raw == "[DONE]":
                    continue
                try:
                    event = json.loads(raw)
                    text = event["candidates"][0]["content"]["parts"][0]["text"]
                    if text:
                        yield json.dumps({"type": "text", "text": text})
                except (KeyError, IndexError, json.JSONDecodeError):
                    continue
