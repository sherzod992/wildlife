from pydantic import BaseModel


class PredictionItem(BaseModel):
    label: str
    confidence: float


class AnalyzeResponse(BaseModel):
    original_image: str
    cropped_image: str
    predictions: list[PredictionItem]
