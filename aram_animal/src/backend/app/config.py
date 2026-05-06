from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[3]
ENGINES_DIR = BASE_DIR / "engines"
YOLO_MODEL_PATH = ENGINES_DIR / "yolo" / "best.pt"
CNN_MODEL_PATH = ENGINES_DIR / "cnn" / "cnn_stage2_best.pt"

UPLOAD_DIR = BASE_DIR / "src" / "backend" / "uploads"
RESULT_DIR = BASE_DIR / "src" / "backend" / "results"

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
RESULT_DIR.mkdir(parents=True, exist_ok=True)
