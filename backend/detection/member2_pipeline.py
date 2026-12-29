import os
import json
import subprocess

from segmentation.sam_segmenter import SAM2Segmenter
from segmentation.room_segmenter import RoomSegmenter


class Member2Pipeline:

    def __init__(self):

        self.base_dir = os.path.dirname(
            os.path.abspath(__file__)
        )

        self.yolo_runner = os.path.join(
            self.base_dir,
            "yolo_runner.py"
        )

        print("Loading SAM 2...")

        self.sam2 = SAM2Segmenter()

        print("SAM 2 ready.")

        print("Loading SegFormer...")

        self.room_segmenter = RoomSegmenter()

        print("SegFormer ready.")

    def process(self, image_path, output_folder):

        os.makedirs(
            output_folder,
            exist_ok=True
        )

        preprocessed_path = os.path.join(
            output_folder,
            "preprocessed.jpg"
        )

        detection_path = os.path.join(
            output_folder,
            "yolo_detection.jpg"
        )

        room_segmentation_folder = os.path.join(
            output_folder,
            "room_masks"
        )

        print("\n================================")
        print("STEP 1: OpenCV + YOLO")
        print("================================")

        project_root = os.path.abspath(
            os.path.join(
                self.base_dir,
                "..",
                ".."
            )
        )

        yolo_python = os.path.join(
            project_root,
            ".venv",
            "Scripts",
            "python.exe"
        )

        print(
            f"Using YOLO Python:\n{yolo_python}"
        )

        if not os.path.exists(yolo_python):
            raise FileNotFoundError(
                f"YOLO Python not found:\n{yolo_python}"
            )

        command = [
            yolo_python,
            self.yolo_runner,
            image_path,
            preprocessed_path,
            detection_path
        ]

        result = subprocess.run(
            command,
            capture_output=True,
            text=True
        )

        if result.returncode != 0:

            print("YOLO ERROR:")
            print(result.stderr)

            raise RuntimeError(
                "YOLO processing failed."
            )

        lines = (
            result.stdout
            .strip()
            .splitlines()
        )

        if not lines:
            raise RuntimeError(
                "YOLO returned no output."
            )

        detections = json.loads(
            lines[-1]
        )

        print(
            f"YOLO detected {len(detections)} objects."
        )

        print("\n================================")
        print("STEP 2: SAM 2 OBJECT SEGMENTATION")
        print("================================")

        segmentation_results = []

        for index, detection in enumerate(detections):

            object_class = detection["class"]

            print(
                f"\nSegmenting object "
                f"{index + 1}: {object_class}"
            )

            safe_name = object_class.replace(
                " ",
                "_"
            )

            output_path = os.path.join(
                output_folder,
                f"{index + 1}_{safe_name}_mask.jpg"
            )

            segmentation = self.sam2.segment_with_box(
                preprocessed_path,
                detection["bbox"],
                output_path
            )

            segmentation_results.append({
                "class": object_class,
                "confidence": detection["confidence"],
                "bbox": detection["bbox"],
                "segmentation": segmentation
            })

        print("\n================================")
        print("STEP 3: ROOM SEGMENTATION")
        print("================================")

        room_segmentation = (
            self.room_segmenter.segment(
                preprocessed_path,
                room_segmentation_folder
            )
        )

        print(
            "Room classes detected:",
            room_segmentation["detected_classes"]
        )

        final_result = {

            "success": True,

            "input_image": image_path,

            "preprocessed_image": (
                preprocessed_path
            ),

            "detection_image": (
                detection_path
            ),

            "objects": (
                segmentation_results
            ),

            "room_segmentation": (
                room_segmentation
            )
        }

        json_path = os.path.join(
            output_folder,
            "member2_results.json"
        )

        with open(
            json_path,
            "w",
            encoding="utf-8"
        ) as file:

            json.dump(
                final_result,
                file,
                indent=4
            )

        print("\n================================")
        print("MEMBER 2 PIPELINE COMPLETE")
        print("================================")

        print(
            f"Results saved to:\n{json_path}"
        )

        return final_result
