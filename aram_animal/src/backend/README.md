# Backend 실행 방법

```bash
cd src/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8100
```

API:
- `GET /health`
- `POST /analyze` (`file` 필드로 이미지 업로드)
