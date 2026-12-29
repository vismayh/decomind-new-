import os
import cv2

from sam_segmenter import SAM2Segmenter


class YOLOToSAM2Pipeline:

    def __init__(self):
        print("Initializing YOLO → SAM 2 pipeline...")

        self.sam2 = SAM2Segmenter()

        print("Pipeline initialized successfully.")

    def segment_detections(
        self,
        image_path,
        detections,
        output_folder
    ):
        """
        Send YOLO detections to SAM 2.

        detections format:

        [
            {
                "class": "couch",
                "confidence": 0.892,
                "bbox": {
                    "x1": 0,
                    "y1": 250,
                    "x2": 245,
                    "y2": 450
                }
            }
        ]
        """

        os.makedirs(
            output_folder,
            exist_ok=True
        )

        results = []

        for index, detection in enumerate(detections):

            object_class = detection["class"]

            confidence = detection["confidence"]

            bbox = detection["bbox"]

            print()
            print(
                f"Processing object {index + 1}: "
                f"{object_class}"
            )

            output_path = os.path.join(
                output_folder,
                f"{index + 1}_{object_class}_mask.jpg"
            )

            result = self.sam2.segment_with_box(
                image_path,
                bbox,
                output_path
            )

            results.append({
                "class": object_class,
                "confidence": confidence,
                "bbox": bbox,
                "segmentation": result
            })

        return results