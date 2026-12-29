import sys
import os

sys.path.insert(
    0,
    os.path.dirname(os.path.abspath(__file__))
)
from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import uuid

from preprocessing.preprocess import preprocess_image
from detection.yolo_detector import YOLODetector


app = Flask(__name__)
CORS(app)

UPLOAD_FOLDER = "backend/detection/uploads"
OUTPUT_FOLDER = "backend/detection/outputs"

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(OUTPUT_FOLDER, exist_ok=True)

detector = YOLODetector()


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "success",
        "message": "DECOMIND Member 2 Detection API is running"
    })


@app.route("/api/detection/process", methods=["POST"])
def process_image():

    if "image" not in request.files:
        return jsonify({
            "status": "error",
            "message": "No image uploaded"
        }), 400

    image = request.files["image"]

    if image.filename == "":
        return jsonify({
            "status": "error",
            "message": "No image selected"
        }), 400

    # Create unique filename
    file_id = str(uuid.uuid4())[:8]
    filename = f"{file_id}_{image.filename}"

    input_path = os.path.join(UPLOAD_FOLDER, filename)
    preprocessed_path = os.path.join(
        OUTPUT_FOLDER,
        f"{file_id}_preprocessed.jpg"
    )
    detection_path = os.path.join(
        OUTPUT_FOLDER,
        f"{file_id}_detection.jpg"
    )

    # Save uploaded image
    image.save(input_path)

    # OpenCV preprocessing
    preprocess_image(
        input_path,
        preprocessed_path
    )

    # YOLO detection
    detections = detector.detect(
        preprocessed_path,
        detection_path
    )

    return jsonify({
        "status": "success",
        "message": "Image processed successfully",
        "detections": detections,
        "detection_image": detection_path,
        "preprocessed_image": preprocessed_path
    })


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )