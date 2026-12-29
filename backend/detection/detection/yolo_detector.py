from ultralytics import YOLO
import cv2


class YOLODetector:

    def __init__(self, model_name="yolo11n.pt"):
        print("Loading YOLO model...")

        self.model = YOLO(model_name)

        print("YOLO model loaded successfully.")

    def detect(self, image_path, output_path):

        results = self.model.predict(
            source=image_path,
            conf=0.25,
            save=False,
            verbose=False
        )

        result = results[0]

        # Save image with bounding boxes
        plotted_image = result.plot()

        cv2.imwrite(
            output_path,
            plotted_image
        )

        detections = []

        for box in result.boxes:

            class_id = int(box.cls[0])

            confidence = float(
                box.conf[0]
            )

            # YOLO bounding box
            x1, y1, x2, y2 = box.xyxy[0].tolist()

            detections.append({
                "class": self.model.names[class_id],
                "confidence": round(
                    confidence,
                    3
                ),
                "bbox": {
                    "x1": round(x1),
                    "y1": round(y1),
                    "x2": round(x2),
                    "y2": round(y2)
                }
            })

        return detections