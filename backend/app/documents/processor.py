import os
from pathlib import Path
from typing import Optional


def extract_text_from_pdf(file_path: str) -> Optional[str]:
    try:
        import PyPDF2
        text_parts = []
        with open(file_path, "rb") as f:
            reader = PyPDF2.PdfReader(f)
            for page in reader.pages:
                text = page.extract_text()
                if text:
                    text_parts.append(text)
        return "\n".join(text_parts)
    except Exception as e:
        print(f"[PDF ERROR] {file_path}: {e}")
        return None


def extract_text_from_docx(file_path: str) -> Optional[str]:
    try:
        from docx import Document
        doc = Document(file_path)
        paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
        return "\n".join(paragraphs)
    except Exception as e:
        print(f"[DOCX ERROR] {file_path}: {e}")
        return None


def extract_text(file_path: str) -> Optional[str]:
    ext = Path(file_path).suffix.lower()
    if ext == ".pdf":
        return extract_text_from_pdf(file_path)
    elif ext == ".docx":
        return extract_text_from_docx(file_path)
    return None


def scan_knowledge_base(kb_path: str) -> list[str]:
    supported = {".pdf", ".docx"}
    kb = Path(kb_path)
    if not kb.is_dir():
        return []
    files = []
    for entry in kb.iterdir():
        if entry.is_file() and entry.suffix.lower() in supported:
            files.append(str(entry))
    return sorted(files)
