# Helpdesk Assistant AI

RAG-based chatbot untuk menjawab pertanyaan seputar dokumentasi internal IT perusahaan. Dibangun dengan FastAPI, ChromaDB, Gemini API, dan React + Vite.

---

## Daftar Isi

1. [Prasyarat](#1-prasyarat)
2. [Struktur Project](#2-struktur-project)
3. [Konfigurasi File .env](#3-konfigurasi-file-env)
4. [Setup Backend (Python)](#4-setup-backend-python)
5. [Tambahkan Dokumen Knowledge Base](#5-tambahkan-dokumen-knowledge-base)
6. [Jalankan Backend](#6-jalankan-backend)
7. [Setup & Jalankan Frontend](#7-setup--jalankan-frontend)
8. [Buka Aplikasi](#8-buka-aplikasi)
9. [Cara Pakai](#9-cara-pakai)
10. [Troubleshooting](#10-troubleshooting)
11. [Stack Teknologi](#11-stack-teknologi)

---

## 1. Prasyarat

Pastikan semua tools berikut sudah terinstall di komputer sebelum mulai.

### Python 3.10+

Download di [python.org](https://www.python.org/downloads/). Saat install di Windows, centang **"Add Python to PATH"**.

Verifikasi instalasi:
```bash
python --version
# Harus muncul: Python 3.10.x atau lebih baru
```

### Node.js 18+

Download di [nodejs.org](https://nodejs.org/) (pilih versi LTS).

Verifikasi instalasi:
```bash
node --version
# Harus muncul: v18.x.x atau lebih baru

npm --version
# Harus muncul: 9.x.x atau lebih baru
```

### Gemini API Key

1. Buka [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Login dengan akun Google
3. Klik **"Create API Key"**
4. Copy API key yang dihasilkan — akan dipakai di Langkah 3

---

## 2. Struktur Project

```
Chatbot/
├── backend/
│   ├── app/
│   │   ├── auth/           # JWT authentication
│   │   ├── chat/           # Chat history & endpoints
│   │   ├── documents/      # Document indexing & management
│   │   ├── models/         # Pydantic schemas
│   │   └── rag/            # RAG pipeline (embedding + generation)
│   ├── knowledge_base/     # ← taruh file PDF/DOCX di sini
│   ├── chroma_db/          # Vector database (auto-generated)
│   ├── main.py
│   ├── requirements.txt
│   ├── .env                # ← wajib dibuat (lihat Langkah 3)
│   └── .env.example        # Template .env
└── frontend/
    ├── src/
    │   ├── api/            # Axios & fetch client
    │   ├── components/     # React components
    │   └── hooks/          # Custom hooks (auth)
    ├── package.json
    └── vite.config.js
```

---

## 3. Konfigurasi File .env

Backend membutuhkan file `.env` untuk menyimpan konfigurasi sensitif.

### Buat file .env

Dari folder root project, jalankan salah satu perintah berikut:

**Windows (Command Prompt / PowerShell):**
```bash
copy backend\.env.example backend\.env
```

**Mac / Linux:**
```bash
cp backend/.env.example backend/.env
```

### Isi file .env

Buka `backend\.env` dengan text editor (VS Code, Notepad, dll), lalu isi nilai-nilainya:

```env
# Gemini API — dapatkan di https://aistudio.google.com/app/apikey
GEMINI_API_KEY=your_gemini_api_key_here

# Model Gemini yang digunakan untuk generate jawaban
GEMINI_MODEL=gemini-2.5-flash-lite

# Kredensial login aplikasi
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin

# Secret key untuk JWT token — ganti dengan string acak yang panjang
JWT_SECRET_KEY=ganti_dengan_string_random_minimal_32_karakter
JWT_ALGORITHM=HS256
JWT_EXPIRE_HOURS=8

# Path penyimpanan (relatif dari folder backend/)
CHROMA_PERSIST_PATH=./chroma_db
KNOWLEDGE_BASE_PATH=./knowledge_base
```

**Catatan penting:**
- `GEMINI_API_KEY` — wajib diisi, tanpa ini backend tidak bisa menjawab pertanyaan
- `GEMINI_MODEL` — gunakan `gemini-2.5-flash-lite` (sudah diuji bekerja dengan API key gratis)
- `JWT_SECRET_KEY` — gunakan string acak panjang untuk keamanan, contoh: `h3lpd3sk-s3cr3t-2024-xYzAbCdEfGh`
- `ADMIN_USERNAME` / `ADMIN_PASSWORD` — kredensial untuk login ke aplikasi

---

## 4. Setup Backend (Python)

Semua perintah berikut dijalankan dari dalam folder `backend/`.

```bash
cd backend
```

### Buat Virtual Environment

Virtual environment (venv) adalah folder isolasi untuk package Python — supaya tidak bentrok dengan project Python lain di komputer.

```bash
python -m venv venv
```

Perintah ini akan membuat folder `backend/venv/` yang berisi Python interpreter tersendiri.

### Aktifkan Virtual Environment

Setiap kali membuka terminal baru untuk menjalankan backend, venv harus diaktifkan terlebih dahulu.

**Windows (PowerShell):**
```powershell
venv\Scripts\activate
```

**Windows (Command Prompt):**
```cmd
venv\Scripts\activate.bat
```

**Mac / Linux:**
```bash
source venv/bin/activate
```

Jika berhasil, nama `(venv)` akan muncul di awal baris terminal:
```
(venv) D:\Projects\Course\Hacktiv8\Chatbot\backend>
```

### Install Dependencies

Setelah venv aktif, install semua package yang dibutuhkan:

```bash
pip install -r requirements.txt
```

Proses ini membutuhkan koneksi internet dan beberapa menit tergantung kecepatan internet. Hanya perlu dilakukan **sekali**.

Verifikasi instalasi berhasil:
```bash
pip list
# Harus muncul daftar package termasuk: fastapi, chromadb, google-generativeai, dll.
```

---

## 5. Tambahkan Dokumen Knowledge Base

Taruh file dokumen yang ingin dijadikan sumber pengetahuan ke dalam folder:

```
backend/knowledge_base/
```

**Format yang didukung:**
- `.pdf` — Dokumen PDF
- `.docx` — Dokumen Microsoft Word

**Contoh:**
```
backend/knowledge_base/
├── SOP_Onboarding_Laptop.pdf
├── Panduan_Jaringan_dan_Akses_Server.pdf
└── Prosedur_Reset_Password_LDAP.docx
```

Dokumen akan **diindeks otomatis** saat backend pertama kali dijalankan. Jika menambah dokumen baru setelah backend sudah berjalan, gunakan tombol Re-index di sidebar aplikasi atau restart backend.

---

## 6. Jalankan Backend

Pastikan:
- Berada di folder `backend/`
- Virtual environment sudah aktif (ada tanda `(venv)`)
- File `.env` sudah diisi

```bash
uvicorn main:app --reload
```

Flag `--reload` membuat server otomatis restart jika ada perubahan kode (berguna saat development).

**Output yang diharapkan di terminal:**
```
INFO:     Started server process [xxxx]
INFO:     Waiting for application startup.
[STARTUP] Indexing 1 new doc(s)...
[STARTUP] Indexed 1, failed 0
INFO:     Application startup complete.
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
```

Backend berjalan di: **`http://localhost:8000`**

Verifikasi dengan buka browser ke `http://localhost:8000` — harus muncul:
```json
{"message": "Helpdesk Assistant AI is running"}
```

**Catatan:** Pesan berikut di terminal adalah normal dan tidak berbahaya:
```
Failed to send telemetry event ...: capture() takes 1 positional argument but 3 were given
```
Ini adalah bug internal di ChromaDB untuk pengiriman analytics — tidak mempengaruhi fungsi database.

---

## 7. Setup & Jalankan Frontend

Buka terminal **baru** (jangan tutup terminal backend yang sedang berjalan), lalu masuk ke folder frontend:

```bash
cd frontend
```

### Install Dependencies

```bash
npm install
```

Proses ini membuat folder `frontend/node_modules/`. Hanya perlu dilakukan **sekali**, atau setiap kali `package.json` berubah.

### Jalankan Development Server

```bash
npm run dev
```

**Output yang diharapkan:**
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

Frontend berjalan di: **`http://localhost:5173`**

---

## 8. Buka Aplikasi

1. Pastikan **backend** berjalan di terminal 1 (port 8000)
2. Pastikan **frontend** berjalan di terminal 2 (port 5173)
3. Buka browser, akses: **`http://localhost:5173`**
4. Login dengan kredensial dari file `.env`:
   - **Username:** nilai `ADMIN_USERNAME` (default: `admin`)
   - **Password:** nilai `ADMIN_PASSWORD` (default: `admin`)

---

## 9. Cara Pakai

### Mode Interaksi

Pilih mode di sidebar kiri sebelum mengirim pesan:

| Mode | Kegunaan |
|---|---|
| **Documentation** | Tanya jawab berdasarkan isi dokumen/SOP secara langsung |
| **Troubleshooting** | Diagnosis masalah bertahap — AI akan mengajukan pertanyaan klarifikasi |
| **Quick Command** | Minta command atau konfigurasi spesifik dalam format code block |

### Re-index Dokumen

Jika menambah dokumen baru ke `knowledge_base/` saat aplikasi sudah berjalan:

1. Lihat panel **Knowledge Base** di sidebar kiri
2. Klik ikon **refresh** (⟳) di sebelah kanan hitungan dokumen
3. Tunggu hingga status berubah menjadi "indexed"

### Saran Pertanyaan

Klik salah satu saran pertanyaan di halaman awal (sebelum ada chat) untuk langsung mengirimnya.

### New Chat

Klik tombol **New Chat** di sidebar untuk memulai sesi percakapan baru. Riwayat chat sesi sebelumnya tersimpan di database dan bisa dilihat kembali jika session ID sama.

### Streaming Jawaban

Jawaban AI ditampilkan secara streaming (muncul kata per kata) — tidak perlu menunggu sampai selesai sebelum mulai membaca.

### Source Citation

Setiap jawaban AI menampilkan badge nama file dokumen yang dijadikan sumber di bawah bubble chat.

---

## 10. Troubleshooting

### Backend tidak bisa start

**Error: `ModuleNotFoundError`**
```
Virtual environment belum aktif atau dependencies belum diinstall.
```
Solusi:
```bash
cd backend
venv\Scripts\activate    # aktifkan venv
pip install -r requirements.txt
```

**Error: `GEMINI_API_KEY not set` atau API key error**
```
File .env tidak ditemukan atau GEMINI_API_KEY belum diisi.
```
Solusi: Pastikan file `backend\.env` ada dan `GEMINI_API_KEY` sudah diisi dengan API key yang valid.

**Error: `uvicorn: command not found`**
```
Virtual environment tidak aktif — uvicorn terinstall di dalam venv.
```
Solusi: Aktifkan venv terlebih dahulu (`venv\Scripts\activate`), kemudian jalankan ulang.

### Chat tidak bisa menjawab / error 404 model

**Error: `404 Not Found for models/xxx:generateContent`**
```
Model yang diset di .env tidak tersedia untuk API key ini.
```
Solusi: Pastikan `GEMINI_MODEL=gemini-2.5-flash-lite` di file `.env`.

### Dokumen tidak muncul di sidebar (0 docs / Backend offline)

Kemungkinan penyebab:
1. **Backend belum berjalan** — jalankan `uvicorn main:app --reload` di folder `backend/`
2. **File bukan PDF/DOCX** — cek format file di folder `knowledge_base/`
3. **Dokumen belum di-index** — klik tombol Re-index (⟳) di sidebar

Setelah backend berjalan, sidebar akan otomatis refresh setiap 30 detik.

### Login gagal — 401 Unauthorized

Periksa nilai `ADMIN_USERNAME` dan `ADMIN_PASSWORD` di file `backend\.env`. Pastikan tidak ada spasi di sekitar nilai.

### Frontend tidak bisa konek ke backend

**Gejala:** Chat tidak merespons, semua API gagal

Pastikan:
- Backend berjalan di port **8000** (bukan port lain)
- Frontend berjalan di port **5173** (bukan port lain)
- Tidak ada firewall yang memblokir port tersebut

### ChromaDB warning di terminal

```
Failed to send telemetry event ...: capture() takes 1 positional argument but 3 were given
```

**Normal — abaikan saja.** Ini bug internal ChromaDB v0.5.0 untuk pengiriman analytics. Tidak mempengaruhi fungsi apapun.

### Reset data (mulai dari awal)

Jika ingin menghapus semua data vector dan mulai indexing ulang:

1. Stop backend (Ctrl+C di terminal backend)
2. Hapus folder `backend\chroma_db\`
3. Jalankan backend kembali — dokumen akan diindex ulang otomatis

---

## 11. Stack Teknologi

| Layer | Teknologi | Versi |
|---|---|---|
| Backend framework | FastAPI + Uvicorn | 0.111 / 0.29 |
| AI — Embedding | Gemini Embedding API (`gemini-embedding-001`) | via google-generativeai SDK |
| AI — Generation | Gemini REST API v1 (`gemini-2.5-flash-lite`) | via httpx langsung |
| Vector Database | ChromaDB (persistent, cosine similarity) | 0.5.0 |
| Text Splitter | LangChain RecursiveCharacterTextSplitter | chunk 700, overlap 100 |
| Authentication | JWT HS256 (8 jam expiry) | python-jose |
| Chat History | SQLite via aiosqlite | async |
| Frontend | React 18 + Vite | 18.3 / 5.2 |
| Styling | TailwindCSS + Neobrutalism Design | 3.4 |
| HTTP Client | Axios (REST) + Fetch API (SSE streaming) | — |
