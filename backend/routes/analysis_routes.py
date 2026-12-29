from flask import Blueprint, request, jsonify, send_from_directory, abort
from werkzeug.utils import secure_filename
import json
import os
import subprocess

analysis_bp = Blueprint("analysis", __name__)

BACKEND_FOLDER = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROJECT_ROOT = os.path.dirname(BACKEND_FOLDER)
UPLOAD_FOLDER = os.path.join(BACKEND_FOLDER, "uploads")
OUTPUT_FOLDER = os.path.join(BACKEND_FOLDER, "outputs")
M2_PYTHON = os.path.join(PROJECT_ROOT, ".venv", "Scripts", "python.exe")
M2_HELPER = os.path.join(BACKEND_FOLDER, "detection", "run_analysis.py")


@analysis_bp.route(
    "/api/analysis/images/<output_name>/<path:filename>",
    methods=["GET"]
)
def serve_analysis_image(output_name, filename):
    safe_output_name = secure_filename(output_name)

    if not safe_output_name or safe_output_name != output_name:
        abort(404)

    base_folder = os.path.abspath(
        os.path.join(OUTPUT_FOLDER, "m2_analysis")
    )
    image_folder = os.path.abspath(
        os.path.join(base_folder, safe_output_name)
    )

    if os.path.commonpath([base_folder, image_folder]) != base_folder:
        abort(404)

    if not os.path.isdir(image_folder):
        abort(404)

    # Allow nested paths such as room_masks/wall_mask.png,
    # while rejecting absolute paths and directory traversal.
    safe_relative_path = os.path.normpath(filename)

    if (
        os.path.isabs(safe_relative_path)
        or safe_relative_path in (".", "..")
        or safe_relative_path.startswith(".." + os.sep)
    ):
        abort(404)

    allowed_extensions = (".jpg", ".jpeg", ".png", ".webp")

    if not safe_relative_path.lower().endswith(allowed_extensions):
        abort(404)

    requested_path = os.path.abspath(
        os.path.join(image_folder, safe_relative_path)
    )

    if os.path.commonpath([image_folder, requested_path]) != image_folder:
        abort(404)

    if not os.path.isfile(requested_path):
        abort(404)

    return send_from_directory(
        image_folder,
        safe_relative_path.replace("\\", "/")
    )

@analysis_bp.route("/api/analysis/process", methods=["POST"])
def process_analysis():
    data = request.get_json(silent=True)

    if not data:
        return jsonify({
            "status": "error",
            "message": "No analysis data received"
        }), 400

    supplied_filename = data.get("image_filename")

    if not isinstance(supplied_filename, str) or not supplied_filename.strip():
        return jsonify({
            "status": "error",
            "message": "Image filename is required"
        }), 400

    image_filename = secure_filename(supplied_filename)

    if not image_filename or image_filename != supplied_filename:
        return jsonify({
            "status": "error",
            "message": "Invalid image filename"
        }), 400

    image_path = os.path.abspath(os.path.join(UPLOAD_FOLDER, image_filename))

    if os.path.commonpath([UPLOAD_FOLDER, image_path]) != os.path.abspath(UPLOAD_FOLDER):
        return jsonify({
            "status": "error",
            "message": "Invalid image path"
        }), 400

    if not os.path.isfile(image_path):
        return jsonify({
            "status": "error",
            "message": "Image not found. Please upload the room image first."
        }), 404

    if not os.path.isfile(M2_PYTHON) or not os.path.isfile(M2_HELPER):
        return jsonify({
            "status": "error",
            "message": "M2 analysis environment or helper script is missing"
        }), 500

    output_name = os.path.splitext(image_filename)[0]
    output_path = os.path.join(OUTPUT_FOLDER, "m2_analysis", output_name)

    try:
        result = subprocess.run(
            [
                M2_PYTHON,
                M2_HELPER,
                image_path,
                output_path
            ],
            capture_output=True,
            text=True,
            timeout=900,
            cwd=os.path.expanduser("~")
        )

        if result.returncode != 0:
            print("M2 analysis failed:")
            print(result.stderr[-6000:])

            return jsonify({
                "status": "error",
                "message": "Room analysis failed. Check the backend terminal for details."
            }), 500

        result_line = next(
            (
                line[len("DECOMIND_M2_RESULT="):]
                for line in result.stdout.splitlines()
                if line.startswith("DECOMIND_M2_RESULT=")
            ),
            None
        )

        if not result_line:
            print("M2 helper did not return its result marker.")
            print(result.stdout[-3000:])

            return jsonify({
                "status": "error",
                "message": "M2 analysis completed without returning valid results"
            }), 500

        m2_result = json.loads(result_line)

        if not m2_result.get("success"):
            return jsonify({
                "status": "error",
                "message": "M2 analysis did not complete successfully"
            }), 500

        objects = m2_result.get("objects", [])
        room_segmentation = m2_result.get("room_segmentation", {})
        room_classes = room_segmentation.get("detected_classes", [])

        return jsonify({
            "status": "success",
            "message": "Room analysis completed successfully",
            "image": {
                "filename": image_filename
            },
            "analysis": {
                "detected_objects": [
                    item.get("class")
                    for item in objects
                    if item.get("class")
                ],
                "objects": objects,
                "segmentation": {
                    "detected_classes": room_classes,
                    "masks": room_segmentation.get("masks", [])
                },
                "detection_image": os.path.basename(
                    m2_result.get("detection_image", "")
                ),
                "model_status": "completed"
            }
        }), 200

    except subprocess.TimeoutExpired:
        return jsonify({
            "status": "error",
            "message": "Room analysis timed out. Try again with a smaller image."
        }), 504

    except (OSError, json.JSONDecodeError) as exc:
        print("M2 integration error:", str(exc))

        return jsonify({
            "status": "error",
            "message": "Could not process the room analysis results"
        }), 500
