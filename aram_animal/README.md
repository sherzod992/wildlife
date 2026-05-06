# Aram Animal Demo

YOLO(1차 검출) + CNN(2차 확정) 파이프라인으로 동물 분석 시연을 위한 프로젝트입니다.

## 구조

- `engines/yolo/best.pt`: 전체 화면에서 동물 영역 검출
- `engines/cnn/cnn_stage2_best.pt`: 크롭 이미지를 최종 분류
- `src/backend`: FastAPI 서버
- `src/frontend`: React + CSS 시연 UI

## 1) 백엔드 실행

```bash
cd src/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8100
```

## 2) 프론트 실행

```bash
cd src/frontend
npm install
npm run dev
```

브라우저: `http://localhost:5173`
