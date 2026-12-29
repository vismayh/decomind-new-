
import sys
import os
import json
import contextlib
import io

# Add detection folder to Python path
sys.path.insert(
    0,
    os.path.dirname(
        os.path.abspath(__file__)
    )
)

from preprocessing.preprocess import preprocess_image
from detection.yolo_detector import YOLODetector


def main():

    if len(sys.argv) != 4:
        print(
            "Usage: python yolo_runner.py "
            "<input_image> "
            "<preprocessed_output> "
            "<detection_output>"
        )
        sys.exit(1)

    input_image = sys.argv[1]
    preprocessed_output = sys.argv[2]
    detection_output = sys.argv[3]

    # -----------------------------
    # STEP 1: OpenCV preprocessing
    # -----------------------------

    preprocess_image(
        input_image,
        preprocessed_output
    )

    # -----------------------------
    # STEP 2: YOLO detection
    # -----------------------------

    captured_output = io.StringIO()

    with contextlib.redirect_stdout(
        captured_output
    ):

        detector = YOLODetector()

        detections = detector.detect(
            preprocessed_output,
            detection_output
        )

    # -----------------------------
    # STEP 3: Return JSON
    # -----------------------------

    print(
        json.dumps(detections)
    )


if __name__ == "__main__":
    main()
