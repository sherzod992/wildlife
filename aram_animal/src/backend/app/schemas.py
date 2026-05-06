from pydantic import BaseModel


class PredictionItem(BaseModel):
    label: str
    confidence: float


class YoloDetection(BaseModel):
    """원본 이미지 좌표계 기준 픽셀 바운딩 박스 (왼쪽 위 x1,y1 · 오른쪽 아래 x2,y2).

    ``label``: 박스 옆 표시 및 설명용. CNN 크롭 분류 상위 1종(검출기 자체 종명과 동일하지 않을 수 있음).
    ``yolo_detector_label``: YOLO 분류 헤드가 붙인 원시 클래스명(예: coco 계열 영문).
    """

    label: str
    yolo_detector_label: str | None = None
    x1: float
    y1: float
    x2: float
    y2: float


class AnalyzeResponse(BaseModel):
    original_image: str
    cropped_image: str
    predictions: list[PredictionItem]
    detection: YoloDetection | None = None
