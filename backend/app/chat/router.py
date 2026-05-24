import json
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from typing import List
from app.auth.utils import get_current_user
from app.models.schemas import ChatRequest, ChatResponse, ChatMessage
from app.chat.service import get_history, save_message, delete_history, get_history_for_llm
from app.rag.pipeline import generate_answer, stream_answer_async

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("", response_model=ChatResponse)
async def chat(body: ChatRequest, _: str = Depends(get_current_user)):
    await save_message(body.session_id, "user", body.message, body.mode.value)
    history = await get_history_for_llm(body.session_id)
    answer, sources = await generate_answer(
        question=body.message,
        mode=body.mode.value,
        history=history[:-1],
    )
    await save_message(body.session_id, "assistant", answer, body.mode.value)
    return ChatResponse(answer=answer, session_id=body.session_id, mode=body.mode.value, sources=sources)


@router.post("/stream")
async def chat_stream(body: ChatRequest, _: str = Depends(get_current_user)):
    await save_message(body.session_id, "user", body.message, body.mode.value)
    history = await get_history_for_llm(body.session_id)
    full_parts: List[str] = []

    async def generate():
        async for chunk_data in stream_answer_async(body.message, body.mode.value, history[:-1]):
            parsed = json.loads(chunk_data)
            if parsed.get("type") == "text":
                full_parts.append(parsed.get("text", ""))
            yield f"data: {chunk_data}\n\n".encode()

        full_text = "".join(full_parts)
        if full_text:
            await save_message(body.session_id, "assistant", full_text, body.mode.value)
        yield b"data: [DONE]\n\n"

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@router.get("/history/{session_id}", response_model=List[ChatMessage])
async def history(session_id: str, _: str = Depends(get_current_user)):
    return await get_history(session_id)


@router.delete("/history/{session_id}")
async def clear_history(session_id: str, _: str = Depends(get_current_user)):
    deleted = await delete_history(session_id)
    return {"deleted": deleted, "session_id": session_id}
