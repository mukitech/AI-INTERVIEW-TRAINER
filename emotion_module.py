from fastapi import APIRouter, UploadFile, File
from fer import FER
import cv2
import numpy as np
import mediapipe as mp

router = APIRouter()

# Initialize detectors
mp_face = mp.solutions.face_mesh  # type: ignore
face_mesh = mp_face.FaceMesh(static_image_mode=True)
emotion_detector = FER(mtcnn=True)

@router.post("/analyze-emotion")
async def analyze_emotion(file: UploadFile = File(...)):
    contents = await file.read()
    np_arr = np.frombuffer(contents, np.uint8)
    frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

    # Emotion detection
    emotions = emotion_detector.detect_emotions(frame)
    top_emotion = "unknown"
    if emotions:
        top_emotion = max(emotions[0]["emotions"], key=emotions[0]["emotions"].get)

    # Face mesh detection
    results = face_mesh.process(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
    body_status = "not detected"
    if results.multi_face_landmarks:
        body_status = "active"

    return {
        "emotion": top_emotion,
        "body_language": body_status
    }
