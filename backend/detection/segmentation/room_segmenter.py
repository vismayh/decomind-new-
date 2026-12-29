import os
import cv2
import numpy as np
import torch

from PIL import Image
from transformers import (
    SegformerImageProcessor,
    SegformerForSemanticSegmentation
)


class RoomSegmenter:

    def __init__(self):

        print("Loading SegFormer room segmentation model...")

        self.model_name = (
            "nvidia/segformer-b0-finetuned-ade-512-512"
        )

        self.processor = (
            SegformerImageProcessor
            .from_pretrained(self.model_name)
        )

        self.model = (
            SegformerForSemanticSegmentation
            .from_pretrained(self.model_name)
        )

        self.model.eval()

        print("SegFormer room segmentation model loaded.")


    def segment(self, image_path, output_folder):

        os.makedirs(
            output_folder,
            exist_ok=True
        )

        image = Image.open(
            image_path
        ).convert("RGB")

        inputs = self.processor(
            images=image,
            return_tensors="pt"
        )

        with torch.no_grad():

            outputs = self.model(
                **inputs
            )

        logits = torch.nn.functional.interpolate(
            outputs.logits,
            size=image.size[::-1],
            mode="bilinear",
            align_corners=False
        )

        segmentation = (
            logits.argmax(dim=1)[0]
            .cpu()
            .numpy()
        )

        id2label = self.model.config.id2label
        # Create a combined coloured segmentation overlay.
        # RGB colours are used here because the source image is RGB.
        color_map_rgb = {
            "wall": (230, 100, 80),
            "floor": (240, 190, 40),
            "ceiling": (50, 120, 220),
            "door": (180, 80, 180),
            "windowpane": (40, 200, 180),
            "bed": (40, 80, 180),
            "sofa": (80, 160, 40),
            "chair": (220, 220, 40),
            "table": (180, 80, 220),
        }

        original_rgb = np.array(image)
        overlay_rgb = original_rgb.copy()

        for class_id, class_name in self.model.config.id2label.items():
            class_name = class_name.strip().lower()

            if class_name not in color_map_rgb:
                continue

            class_mask = segmentation == int(class_id)

            if not np.any(class_mask):
                continue

            overlay_rgb[class_mask] = color_map_rgb[class_name]

        # Blend predicted colours with the original room image.
        overlay_rgb = cv2.addWeighted(
            original_rgb,
            0.55,
            overlay_rgb,
            0.45,
            0
        )

        overlay_path = os.path.join(
            output_folder,
            "room_segmentation_overlay.jpg"
        )

        cv2.imwrite(
            overlay_path,
            cv2.cvtColor(overlay_rgb, cv2.COLOR_RGB2BGR)
        )

        target_classes = {
            "wall",
            "floor",
            "ceiling",
            "door",
            "windowpane",
            "bed",
            "sofa",
            "chair",
            "table"
        }

        results = []

        for class_id, class_name in id2label.items():

            class_name = class_name.strip().lower()

            if class_name not in target_classes:
                continue

            mask = (
                segmentation == int(class_id)
            )

            if not np.any(mask):
                continue

            mask_image = (
                mask.astype(np.uint8) * 255
            )

            safe_name = (
                class_name
                .replace(" ", "_")
            )

            output_path = os.path.join(
                output_folder,
                f"{safe_name}_mask.png"
            )


            # Preserve the original binary mask for processing.
            cv2.imwrite(output_path, mask_image)

            # Create a separate, coloured mask for visual display.
            color_map = {
                "wall": (80, 100, 230),       # Red-orange
                "floor": (40, 190, 240),      # Yellow-orange
                "ceiling": (220, 120, 50),    # Blue
                "door": (180, 80, 180),       # Purple
                "windowpane": (180, 200, 40), # Cyan-green
                "bed": (180, 80, 40),
                "sofa": (40, 160, 80),
                "chair": (40, 220, 220),
                "table": (220, 80, 180)
            }

            color = color_map.get(
                class_name,
                (200, 200, 200)
            )

            colored_mask = np.zeros(
                (mask.shape[0], mask.shape[1], 3),
                dtype=np.uint8
            )

            colored_mask[mask] = color

            color_output_path = os.path.join(
                output_folder,
                f"{safe_name}_color_mask.png"
            )

            cv2.imwrite(
                color_output_path,
                colored_mask
            )

            results.append({
                "class": class_name,
                "mask_path": output_path,
                "color_mask_path": color_output_path
            })


        return {
            "success": True,
            "detected_classes": [
                item["class"]
                for item in results
            ],
            "masks": results
        }


if __name__ == "__main__":

    print(
        "RoomSegmenter module loaded successfully."
    )
