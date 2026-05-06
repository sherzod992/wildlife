from __future__ import annotations

from pathlib import Path
from typing import Any
from uuid import uuid4

import cv2
import numpy as np
import torch
from torchvision import models, transforms
from ultralytics import YOLO

from .config import CNN_MODEL_PATH, RESULT_DIR, YOLO_MODEL_PATH


class AnimalPipeline:
    def __init__(self) -> None:
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.yolo_model = YOLO(str(YOLO_MODEL_PATH))
        self.cnn_model, self.class_names = self._load_cnn_model(CNN_MODEL_PATH)
        self.cnn_transform = transforms.Compose(
            [
                transforms.ToPILImage(),
                transforms.Resize((224, 224)),
                transforms.ToTensor(),
                transforms.Normalize(
                    mean=[0.485, 0.456, 0.406],
                    std=[0.229, 0.224, 0.225],
                ),
            ]
        )

    def _load_cnn_model(self, model_path: Path) -> tuple[torch.nn.Module, list[str]]:
        ckpt = torch.load(model_path, map_location=self.device)
        class_names = ckpt.get("class_names")
        if not class_names:
            raise ValueError("CNN 체크포인트에 class_names가 없습니다.")

        model_name = ckpt.get("model_name", "resnet18")
        if model_name != "resnet18":
            raise ValueError(f"지원하지 않는 CNN 모델: {model_name}")

        model = models.resnet18(weights=None)
        model.fc = torch.nn.Linear(model.fc.in_features, len(class_names))
        model.load_state_dict(ckpt["model_state_dict"])
        model.to(self.device)
        model.eval()
        return model, class_names

    def _safe_crop(self, image: np.ndarray, box: list[float]) -> np.ndarray:
        h, w = image.shape[:2]
        x1, y1, x2, y2 = box
        x1 = max(int(x1), 0)
        y1 = max(int(y1), 0)
        x2 = min(int(x2), w)
        y2 = min(int(y2), h)

        if x2 <= x1 or y2 <= y1:
            return image
        return image[y1:y2, x1:x2]

    def _extract_first_detection(
        self, yolo_result: Any
    ) -> tuple[list[float], str] | None:
        boxes = yolo_result.boxes
        if boxes is None or len(boxes) == 0:
            return None

        conf_tensor = boxes.conf
        best_index = int(torch.argmax(conf_tensor).item())
        best_box = boxes.xyxy[best_index].tolist()
        cls_id = int(boxes.cls[best_index].item())
        names = getattr(yolo_result, "names", None) or {}
        label = str(names.get(cls_id, cls_id))
        return best_box, label

    def run(self, image_path: Path) -> dict[str, Any]:
        yolo_results = self.yolo_model.predict(str(image_path), verbose=False)
        first = yolo_results[0]
        det = self._extract_first_detection(first)
        box = det[0] if det else None
        yolo_class_name = det[1] if det else None

        image_bgr = cv2.imread(str(image_path))
        if image_bgr is None:
            raise ValueError("이미지를 읽을 수 없습니다.")

        detection: dict[str, Any] | None = None
        if box is not None and yolo_class_name is not None:
            detection = {
                "label": yolo_class_name,
                "yolo_detector_label": yolo_class_name,
                "x1": float(box[0]),
                "y1": float(box[1]),
                "x2": float(box[2]),
                "y2": float(box[3]),
            }

        cropped = image_bgr if box is None else self._safe_crop(image_bgr, box)
        cropped_name = f"{uuid4().hex}_crop.jpg"
        cropped_path = RESULT_DIR / cropped_name
        cv2.imwrite(str(cropped_path), cropped)

        cropped_rgb = cv2.cvtColor(cropped, cv2.COLOR_BGR2RGB)
        input_tensor = self.cnn_transform(cropped_rgb).unsqueeze(0).to(self.device)

        with torch.no_grad():
            logits = self.cnn_model(input_tensor)
            probs = torch.softmax(logits, dim=1)[0]

        topk = min(5, probs.shape[0])
        values, indices = torch.topk(probs, k=topk)
        predictions: list[dict[str, Any]] = []
        for idx, conf in zip(indices.tolist(), values.tolist()):
            label = self.class_names[int(idx)]
            predictions.append(
                {
                    "label": label,
                    "confidence": round(float(conf) * 100, 2),
                }
            )

        if detection is not None and predictions:
            detection["label"] = predictions[0]["label"]

        return {
            "cropped_image": cropped_name,
            "predictions": predictions,
            "detection": detection,
        }
