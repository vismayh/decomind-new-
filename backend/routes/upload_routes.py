from flask import Blueprint, request, jsonify
import os
from werkzeug.utils import secure_filename

upload_bp = Blueprint("upload", __name__)

UPLOAD_FOLDER = os.path.join(
    os.path.dirname(os.path.dirname(__file__)),
    "uploads"
)

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}


def allowed_file(filename):
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS
    )


@upload_bp.route("/api/upload", methods=["POST"])
def upload_image():

    # Check image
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

    if not allowed_file(image.filename):
        return jsonify({
            "status": "error",
            "message": "Unsupported image format"
        }), 400

    # Get user preferences
    room_type = request.form.get("room_type")
    style = request.form.get("style")
    budget = request.form.get("budget")

    primary_color = request.form.get("primary_color")
    secondary_color = request.form.get("secondary_color")
    accent_color = request.form.get("accent_color")

    # Validate required preferences
    if not room_type:
        return jsonify({
            "status": "error",
            "message": "Room type is required"
        }), 400

    if not style:
        return jsonify({
            "status": "error",
            "message": "Interior style is required"
        }), 400

    if not budget:
        return jsonify({
            "status": "error",
            "message": "Budget is required"
        }), 400

    # Save image
    filename = secure_filename(image.filename)

    os.makedirs(UPLOAD_FOLDER, exist_ok=True)

    image_path = os.path.join(UPLOAD_FOLDER, filename)
    image.save(image_path)

    return jsonify({
        "status": "success",
        "message": "Room image and preferences received successfully",

        "image": {
            "filename": filename
        },

        "preferences": {
            "room_type": room_type,
            "style": style,
            "budget": budget,

            "color_palette": {
                "primary": primary_color,
                "secondary": secondary_color,
                "accent": accent_color
            }
        }
    }), 200