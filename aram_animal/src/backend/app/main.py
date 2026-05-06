from __future__ import annotations

from pathlib import Path
from uuid import uuid4

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import RESULT_DIR, UPLOAD_DIR
from .inference import AnimalPipeline
from .schemas import AnalyzeResponse, PredictionItem, YoloDetection

app = FastAPI(title="Aram Animal Demo API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static/results", StaticFiles(directory=RESULT_DIR), name="results")
app.mount("/static/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

pipeline = AnimalPipeline()


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze_image(file: UploadFile = File(...)) -> AnalyzeResponse:
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="이미지 파일만 업로드 가능합니다.")

    suffix = Path(file.filename or "upload.jpg").suffix or ".jpg"
    upload_name = f"{uuid4().hex}{suffix}"
    upload_path = UPLOAD_DIR / upload_name

    with upload_path.open("wb") as f:
        f.write(await file.read())

    try:
        result = pipeline.run(upload_path)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"분석 중 오류: {exc}") from exc

    det = result.get("detection")
    return AnalyzeResponse(
        original_image=f"/static/uploads/{upload_name}",
        cropped_image=f"/static/results/{result['cropped_image']}",
        predictions=[
            PredictionItem(label=item["label"], confidence=item["confidence"])
            for item in result["predictions"]
        ],
        detection=YoloDetection(**det) if det else None,
    )
