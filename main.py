
from pathlib import Path
import os
from io import BytesIO

from fastapi import FastAPI, Request, UploadFile, File, HTTPException
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel, Field
from pypdf import PdfReader
from google import genai
from dotenv import load_dotenv


# PROJECT FOLDER
BASE_DIR = Path(__file__).resolve().parent

# LOAD ENVIRONMENT VARIABLES
load_dotenv(BASE_DIR / ".env")

# CREATE FASTAPI APP
app = FastAPI(title="SMARTMATE AI")


# STATIC FOLDER
app.mount(
    "/static",
    StaticFiles(directory=str(BASE_DIR / "static")),
    name="static"
)


# TEMPLATES FOLDER
templates = Jinja2Templates(
    directory=str(BASE_DIR / "templates")
)


# GEMINI API CONFIGURATION
api_key = os.getenv("GEMINI_API_KEY")

client = None

if api_key:
    client = genai.Client(api_key=api_key)


# CHAT MESSAGE MODEL
class ChatMessage(BaseModel):
    type: str
    text: str


# CHAT REQUEST MODEL
class ChatRequest(BaseModel):
    message: str
    history: list[ChatMessage] = Field(default_factory=list)
    document_text: str = ""


# HOME PAGE
@app.get("/")
def home(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="index.html"
    )


# AI CHAT WITH STREAMING
@app.post("/chat")
def chat(data: ChatRequest):

    if client is None:
        raise HTTPException(
            status_code=500,
            detail="AI service is not configured. Please contact the administrator."
        )

    conversation = ""

    for msg in data.history:
        role = "user" if msg.type == "user" else "assistant"
        conversation += f"{role}: {msg.text}\n"

    if data.document_text:
        conversation += (
            f"\nUploaded document content:\n"
            f"{data.document_text}\n"
        )

    conversation += f"user: {data.message}\n"

    def generate():
        try:
            response = client.models.generate_content_stream(
                model="gemini-3.5-flash-lite",
                contents=conversation
            )

            for chunk in response:
                if chunk.text:
                    yield chunk.text

        except Exception as e:
            print("GEMINI ERROR:", e)
            yield "\nSorry! AI response could not be generated. Please try again."

    return StreamingResponse(
        generate(),
        media_type="text/plain"
    )


# FILE UPLOAD
@app.post("/upload")
async def upload_file(file: UploadFile = File(...)):

    filename = (file.filename or "").lower()

    if not filename.endswith((".pdf", ".txt")):
        raise HTTPException(
            status_code=400,
            detail="Only PDF and TXT files are allowed."
        )

    try:
        content = await file.read()

        # EMPTY FILE VALIDATION
        if not content:
            raise HTTPException(
                status_code=400,
                detail="Uploaded file is empty."
            )

        # FILE SIZE VALIDATION
        if len(content) > 5 * 1024 * 1024:
            raise HTTPException(
                status_code=400,
                detail="File size must be below 5 MB."
            )

        # TXT FILE
        if filename.endswith(".txt"):
            text = content.decode("utf-8-sig")

            if not text.strip():
                raise HTTPException(
                    status_code=400,
                    detail="TXT file is empty."
                )

        # PDF FILE
        else:
            pdf = PdfReader(BytesIO(content))

            if len(pdf.pages) > 50:
                raise HTTPException(
                    status_code=400,
                    detail="PDF must not contain more than 50 pages."
                )

            text = "\n".join(
                page.extract_text() or ""
                for page in pdf.pages
            )

            if not text.strip():
                raise HTTPException(
                    status_code=400,
                    detail="No readable text found in this PDF."
                )

        return {
            "filename": file.filename,
            "text": text
        }

    except HTTPException:
        raise

    except UnicodeDecodeError:
        raise HTTPException(
            status_code=400,
            detail="TXT file must use a supported text encoding."
        )

    except Exception as e:
        print("FILE UPLOAD ERROR:", e)
        raise HTTPException(
            status_code=400,
            detail="Unable to read this file."
        )

    finally:
        await file.close()


# HEALTH CHECK
@app.get("/health")
def health():
    return {
        "status": "success",
        "message": "SMARTMATE AI is running!"
    }
