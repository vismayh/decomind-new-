import cv2


def preprocess_image(image_path, output_path=None):
    """
    Preprocess a room image using OpenCV.
    """

    image = cv2.imread(image_path)

    if image is None:
        raise ValueError(f"Could not read image: {image_path}")

    # Resize image
    image = cv2.resize(image, (640, 640))

    # Reduce image noise
    image = cv2.GaussianBlur(image, (3, 3), 0)

    # Save processed image
    if output_path:
        cv2.imwrite(output_path, image)

    return image