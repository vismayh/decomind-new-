import os
import cv2
import numpy as np

from sam2.build_sam import build_sam2
from sam2.sam2_image_predictor import SAM2ImagePredictor


class SAM2Segmenter:

    def __init__(self):

        # Find DECOMIND project root automatically
        self.base_dir = os.path.abspath(
            os.path.join(
                os.path.dirname(__file__),
                "..",
                "..",
                ".."
            )
        )

        # SAM 2 configuration
        self.config = os.path.join(
            self.base_dir,
            "sam2",
            "sam2",
            "configs",
            "sam2.1",
            "sam2.1_hiera_t.yaml"
        )

        # SAM 2 checkpoint
        self.checkpoint = os.path.join(
            self.base_dir,
            "sam2",
            "checkpoints",
            "sam2.1_hiera_tiny.pt"
        )

        # CPU mode
        self.device = "cpu"

        print("Loading SAM 2 model...")

        if not os.path.exists(self.config):
            raise FileNotFoundError(
                f"SAM 2 configuration not found:\n{self.config}"
            )

        if not os.path.exists(self.checkpoint):
            raise FileNotFoundError(
                f"SAM 2 checkpoint not found:\n{self.checkpoint}"
            )

        model = build_sam2(
            self.config,
            self.checkpoint,
            device=self.device
        )

        self.predictor = SAM2ImagePredictor(model)

        print("SAM 2 model loaded successfully.")

    def segment_with_box(
        self,
        image_path,
        bbox,
        output_path
    ):
        """
        Segment an object using a YOLO bounding box.
        """

        print("Reading image...")

        image = cv2.imread(image_path)

        if image is None:
            raise ValueError(
                f"Could not read image: {image_path}"
            )

        image_rgb = cv2.cvtColor(
            image,
            cv2.COLOR_BGR2RGB
        )

        print("Setting image for SAM 2...")

        self.predictor.set_image(image_rgb)

        box = np.array(
            [
                bbox["x1"],
                bbox["y1"],
                bbox["x2"],
                bbox["y2"]
            ],
            dtype=np.float32
        )

        print(
            f"Using YOLO bounding box: {box}"
        )

        print("Generating SAM 2 segmentation...")

        masks, scores, _ = self.predictor.predict(
            box=box,
            multimask_output=True
        )

        best_index = int(np.argmax(scores))

        best_mask = masks[best_index].astype(bool)

        best_score = float(
            scores[best_index]
        )

        print(
            f"Best SAM 2 mask score: {best_score:.4f}"
        )

        overlay = image.copy()

        mask_color = np.zeros_like(image)

        mask_color[:, :] = (
            0,
            255,
            0
        )

        overlay[best_mask] = (
            0.5 * overlay[best_mask]
            + 0.5 * mask_color[best_mask]
        ).astype(np.uint8)

        output_folder = os.path.dirname(
            output_path
        )

        if output_folder:
            os.makedirs(
                output_folder,
                exist_ok=True
            )

        cv2.imwrite(
            output_path,
            overlay
        )

        print(
            f"SAM 2 segmentation saved to:\n"
            f"{output_path}"
        )

        return {
            "success": True,
            "score": best_score,
            "output_path": output_path
        }
