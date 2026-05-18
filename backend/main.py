"""
VisionAid Backend - Stable Realtime Detection Engine
Optimized YOLOv8 backend inspired by the stable reference pipeline.
"""

import base64
import time
from typing import List, Optional
from contextlib import asynccontextmanager

import cv2
import numpy as np

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi import UploadFile, File

from pydantic import BaseModel

from ultralytics import YOLO

# =========================================================
# CONFIG
# =========================================================

MODEL_PATH = "yolov8n.pt"

FOCAL_LENGTH = 700

MIN_CONFIDENCE = 0.55

MAX_DETECTIONS = 6

YOLO_IMAGE_SIZE = 416

IMAGE_WIDTH = 640
IMAGE_HEIGHT = 480

# =========================================================
# ALLOWED LABELS
# =========================================================

REFERENCE_HEIGHTS = {
    "person": 170,

    "chair": 90,
    "couch": 80,
    "bed": 60,
    "dining table": 75,
    "bench": 85,

    "backpack": 50,
    "handbag": 35,
    "suitcase": 65,

    "door": 200,

    "potted plant": 50,

    "dog": 50,
    "cat": 25,

    "refrigerator": 180,
    "microwave": 35,
    "oven": 90,

    "tv": 60,

    "bottle": 25,
}

PRIORITY_SCORES = {
    "person": 100,

    "door": 80,

    "chair": 65,
    "couch": 60,
    "bed": 55,
    "bench": 55,
    "dining table": 55,

    "backpack": 40,
    "handbag": 35,
    "suitcase": 40,

    "dog": 80,
    "cat": 50,

    "potted plant": 20,

    "refrigerator": 40,
    "microwave": 25,
    "oven": 35,

    "tv": 20,

    "bottle": 15,
}

ALLOWED_CLASSES = set(REFERENCE_HEIGHTS.keys())

# =========================================================
# MODEL
# =========================================================

model: Optional[YOLO] = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global model

    print("Loading YOLO model...")

    model = YOLO(MODEL_PATH)

    print("YOLO loaded.")

    yield

    model = None


# =========================================================
# FASTAPI
# =========================================================

app = FastAPI(
    title="VisionAid Backend",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# =========================================================
# MODELS
# =========================================================

class DetectionRequest(BaseModel):
    image: str
    min_confidence: float = MIN_CONFIDENCE


class Detection(BaseModel):
    label: str
    confidence: float
    bbox: List[float]
    distance: float
    direction: str
    dangerLevel: str
    priorityScore: float


class DetectionResponse(BaseModel):
    success: bool
    detections: List[Detection]
    processingTime: float


# =========================================================
# HELPERS
# =========================================================

def decode_image(base64_string: str):
    if "," in base64_string:
        base64_string = base64_string.split(",")[1]

    image_data = base64.b64decode(base64_string)

    np_array = np.frombuffer(image_data, np.uint8)

    image = cv2.imdecode(
        np_array,
        cv2.IMREAD_COLOR
    )

    if image is None:
        raise ValueError("Image decode failed")

    return image


def estimate_distance(
    bbox_height: float,
    label: str,
    image_height: int,
):
    ref_height_cm = REFERENCE_HEIGHTS.get(
        label,
        100
    )

    if bbox_height <= 0:
        return 10.0

    real_height_m = ref_height_cm / 100

    base_distance = (
        real_height_m * FOCAL_LENGTH
    ) / max(bbox_height, 1)

    occupancy = bbox_height / image_height

    occupancy_factor = (
        1 - min(0.35, occupancy * 0.4)
    )

    distance = (
        base_distance * occupancy_factor
    )

    return max(
        0.3,
        min(distance, 12.0)
    )


def determine_direction(
    x: float,
    width: float,
    image_width: int,
):
    cx = x + width / 2

    ratio = cx / image_width

    if ratio < 0.38:
        return "left"

    if ratio > 0.62:
        return "right"

    return "center"


def determine_danger_level(
    distance: float
):
    if distance < 1.5:
        return "high"

    if distance < 3.0:
        return "medium"

    return "low"


def calculate_priority(
    label: str,
    distance: float,
    direction: str,
    danger_level: str,
    confidence: float,
):
    base_priority = (
        PRIORITY_SCORES.get(label, 50)
    )

    distance_factor = (
        1 / max(distance, 0.5)
    )

    direction_factor = (
        1.8
        if direction == "center"
        else 1.0
    )

    danger_factor = (
        2.5
        if danger_level == "high"
        else 1.4
        if danger_level == "medium"
        else 1.0
    )

    return (
        base_priority
        * distance_factor
        * direction_factor
        * danger_factor
        * confidence
    )


# =========================================================
# ROUTES
# =========================================================

@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "modelLoaded": model is not None,
        "timestamp": time.time(),
    }


@app.get("/status")
async def status():
    return {
        "ok": True,
        "modelLoaded": model is not None,
    }

@app.post(
    "/detect",
    response_model=DetectionResponse
)
async def detect_objects(
    file: UploadFile = File(...)
):
    global model

    if model is None:
        raise HTTPException(
            status_code=503,
            detail="Model not loaded",
        )

    start = time.time()

    try:
        # =========================================
        # READ IMAGE
        # =========================================

        contents = await file.read()

        np_array = np.frombuffer(
            contents,
            np.uint8
        )

        image = cv2.imdecode(
            np_array,
            cv2.IMREAD_COLOR
        )

        if image is None:
            raise HTTPException(
                status_code=400,
                detail="Invalid image"
            )

        image_height, image_width = (
            image.shape[:2]
        )

        # =========================================
        # YOLO INFERENCE
        # =========================================

        results = model(
            image,
            verbose=False,
            conf=MIN_CONFIDENCE,
            imgsz=YOLO_IMAGE_SIZE,
            device="cpu",
            max_det=MAX_DETECTIONS,
        )

        detections: List[Detection] = []

        for result in results:
            boxes = result.boxes

            if boxes is None:
                continue

            for box in boxes:
                class_id = int(box.cls[0])

                label = model.names[class_id]

                # =====================================
                # STRICT LABEL FILTER
                # =====================================

                if label not in ALLOWED_CLASSES:
                    continue

                confidence = float(box.conf[0])

                # =====================================
                # HARD CONF FILTER
                # =====================================

                if confidence < MIN_CONFIDENCE:
                    continue

                x1, y1, x2, y2 = (
                    box.xyxy[0].tolist()
                )

                bbox_width = x2 - x1
                bbox_height = y2 - y1

                # =====================================
                # SMALL BOX FILTER
                # =====================================

                if bbox_width < 30:
                    continue

                if bbox_height < 30:
                    continue

                # =====================================
                # GIANT BOX FILTER
                # =====================================

                if (
                    bbox_width
                    > image_width * 0.95
                ):
                    continue

                if (
                    bbox_height
                    > image_height * 0.95
                ):
                    continue

                # =====================================
                # MOTION BLUR FILTER
                # =====================================

                aspect_ratio = (
                    bbox_width /
                    max(bbox_height, 1)
                )

                if aspect_ratio > 4:
                    continue

                if aspect_ratio < 0.15:
                    continue

                # =====================================
                # EDGE FILTER
                # =====================================

                center_x = (
                    x1 + bbox_width / 2
                )

                if (
                    center_x
                    < image_width * 0.03
                ):
                    continue

                if (
                    center_x
                    > image_width * 0.97
                ):
                    continue

                # =====================================
                # DISTANCE
                # =====================================

                distance = estimate_distance(
                    bbox_height,
                    label,
                    image_height,
                )

                # =====================================
                # DIRECTION
                # =====================================

                direction = determine_direction(
                    x1,
                    bbox_width,
                    image_width,
                )

                # =====================================
                # DANGER
                # =====================================

                danger_level = (
                    determine_danger_level(
                        distance
                    )
                )

                # =====================================
                # PRIORITY
                # =====================================

                priority = calculate_priority(
                    label,
                    distance,
                    direction,
                    danger_level,
                    confidence,
                )

                detections.append(
                    Detection(
                        label=label,
                        confidence=round(
                            confidence,
                            3,
                        ),
                        bbox=[
                            round(x1, 1),
                            round(y1, 1),
                            round(
                                bbox_width,
                                1,
                            ),
                            round(
                                bbox_height,
                                1,
                            ),
                        ],
                        distance=round(
                            distance,
                            2,
                        ),
                        direction=direction,
                        dangerLevel=danger_level,
                        priorityScore=round(
                            priority,
                            2,
                        ),
                    )
                )

        detections.sort(
            key=lambda d: d.priorityScore,
            reverse=True,
        )

        processing_time = (
            time.time() - start
        ) * 1000

        return DetectionResponse(
            success=True,
            detections=detections,
            processingTime=round(
                processing_time,
                2,
            ),
        )

    except Exception as e:
        print("Detection error:", e)

        raise HTTPException(
            status_code=500,
            detail=str(e),
        )

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
    )