# VisionAid Backend

YOLOv8-powered object detection API for assistive navigation.

## Setup

1. Create a virtual environment:
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the server:
```bash
python main.py
```

Or with uvicorn directly:
```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

## API Endpoints

### Health Check
```
GET /health
```

### Object Detection
```
POST /detect
Content-Type: application/json

{
  "image": "base64_encoded_image_data",
  "min_confidence": 0.45
}
```

Response:
```json
{
  "success": true,
  "detections": [
    {
      "label": "person",
      "confidence": 0.92,
      "bbox": [100, 50, 200, 400],
      "distance": 2.3,
      "direction": "center",
      "dangerLevel": "medium",
      "priorityScore": 85.5
    }
  ],
  "processingTime": 45.2
}
```

## Detected Objects

The backend detects and reports these obstacles:
- person, car, bus, truck, bicycle
- dog, cat
- chair, couch, dining table
- refrigerator, microwave
- backpack, bottle
- tv, laptop, cell phone

## Distance Estimation

Distance is estimated using the pinhole camera model:
```
Distance = (Reference Height × Focal Length) / Pixel Height
```

Calibrate `FOCAL_LENGTH` in `main.py` for your specific camera for better accuracy.
