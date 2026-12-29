
from flask import Blueprint, request, jsonify
import os
import base64
import uuid
import mimetypes
import requests

design_bp = Blueprint("design", __name__)

BACKEND_FOLDER = os.path.dirname(os.path.dirname(__file__))
UPLOAD_FOLDER = os.path.join(BACKEND_FOLDER, "uploads")
OUTPUT_FOLDER = os.path.join(BACKEND_FOLDER, "outputs")

STABILITY_API_URL = (
    "https://api.stability.ai/v2beta/stable-image/generate/sd3"
)


@design_bp.route("/api/design/generate", methods=["POST"])
def generate_design():
    data = request.get_json(silent=True)

    if not data:
        return jsonify({
            "status": "error",
            "message": "No design data received"
        }), 400

    image_filename = data.get("image_filename")
    room_type = data.get("room_type")
    style = data.get("style")
    budget = data.get("budget")
    color_palette = data.get("color_palette")

    if not image_filename:
        return jsonify({
            "status": "error",
            "message": "Image filename is required"
        }), 400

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

    # Prevent paths supplied by a request from accessing other files.
    safe_filename = os.path.basename(str(image_filename))
    image_path = os.path.join(UPLOAD_FOLDER, safe_filename)

    if not os.path.isfile(image_path):
        return jsonify({
            "status": "error",
            "message": (
                "Uploaded room image was not found. "
                "Please upload it again."
            )
        }), 404

    # Pollinations Classic is the no-key, no-paid-balance option.
    # It generates from text only; it does not accept the uploaded room photo.
    provider = os.environ.get(
        "DECOMIND_AI_PROVIDER", "pollinations"
    ).strip().lower()

    api_url = os.environ.get(
        "DECOMIND_AI_API_URL", ""
    ).strip().rstrip("/")

    pollinations_api_key = os.environ.get(
        "POLLINATIONS_API_KEY", ""
    ).strip()

    pollinations_model = os.environ.get(
        "POLLINATIONS_MODEL", "community/rekty/rekty-dev-3"
    ).strip()

    stability_api_key = os.environ.get(
        "STABILITY_API_KEY", ""
    ).strip()

    user_prompt = str(data.get("prompt") or "").strip()

    if provider == "stability" and not stability_api_key:
        return jsonify({
            "status": "error",
            "message": (
                "Stability AI is selected, but its API key "
                "is not configured."
            )
        }), 503

    if provider == "kaggle" and not api_url:
        return jsonify({
            "status": "error",
            "message": (
                "Kaggle is selected, but DECOMIND_AI_API_URL "
                "is not configured."
            )
        }), 503

    if provider == "pollinations_api" and not pollinations_api_key:
        return jsonify({
            "status": "error",
            "message": (
                "Pollinations API mode requires POLLINATIONS_API_KEY. "
                "The free Classic mode does not require a key; set "
                "DECOMIND_AI_PROVIDER=pollinations to use it."
            )
        }), 503

    if provider not in ("pollinations", "pollinations_api", "stability", "kaggle"):
        return jsonify({
            "status": "error",
            "message": "Unsupported AI generation provider."
        }), 503

    if isinstance(color_palette, dict):
        color = ", ".join(
            str(value)
            for value in color_palette.values()
            if value
        ) or "Neutral"
    elif isinstance(color_palette, str) and color_palette.strip():
        color = color_palette.strip()
    else:
        color = "Neutral"

    generation_prompt = (
        f"Photorealistic interior design concept for a {room_type}. "
        f"Create a {style} style room. Budget: {budget}. "
        f"Preferred color palette: {color}. "
        "Design a cohesive, practical interior with suitable furniture, "
        "finishes, lighting and decor. Show a complete, believable room "
        "with realistic materials and professional architectural "
        "photography. "
        "If no reference photo is supplied to the model, create an "
        "original room concept rather than claiming to preserve a "
        "specific existing room."
    )

    if user_prompt:
        generation_prompt += f" Additional instructions: {user_prompt}"

    try:
        image_mime_type = (
            mimetypes.guess_type(safe_filename)[0]
            or "application/octet-stream"
        )

        if provider == "pollinations":
            # Free Classic endpoint: text-to-image only, no API key.
            # The uploaded file is validated/stored by the existing upload
            # route but is NOT sent to this endpoint.
            from urllib.parse import quote

            encoded_prompt = quote(generation_prompt, safe="")
            response = requests.get(
                f"https://image.pollinations.ai/prompt/{encoded_prompt}",
                params={
                    "width": 768,
                    "height": 768,
                    "nologo": "true"
                },
                headers={"Accept": "image/*"},
                timeout=(15, 240)
            )

        elif provider == "pollinations_api":
            # Paid/API-key image editing route. The selected model must
            # support POST /v1/images/edits; the user's tested
            # rekty-schnell text-only model does not support image editing.
            with open(image_path, "rb") as image_file:
                response = requests.post(
                    "https://gen.pollinations.ai/v1/images/edits",
                    headers={
                        "Authorization": f"Bearer {pollinations_api_key}"
                    },
                    data={
                        "model": pollinations_model,
                        "prompt": generation_prompt,
                        "size": "1024x1024"
                    },
                    files={
                        "image": (
                            safe_filename,
                            image_file,
                            image_mime_type
                        )
                    },
                    timeout=(15, 600)
                )

            # OpenAI-compatible image edit responses normally contain
            # data[0].b64_json rather than raw image bytes.
            if response.status_code == 200:
                try:
                    edit_data = response.json()
                    encoded = edit_data["data"][0].get("b64_json")
                    if encoded:
                        response._content = base64.b64decode(encoded)
                        response.headers["Content-Type"] = "image/png"
                    else:
                        raise ValueError("No b64_json image in edit response")
                except (ValueError, KeyError, IndexError, TypeError):
                    return jsonify({
                        "status": "error",
                        "message": (
                            "Pollinations returned an unexpected image-edit "
                            "response. Check that the selected model supports "
                            "the /v1/images/edits endpoint."
                        )
                    }), 502

        else:
            with open(image_path, "rb") as image_file:
                if provider == "stability":
                    response = requests.post(
                        STABILITY_API_URL,
                        headers={
                            "Authorization": f"Bearer {stability_api_key}",
                            "Accept": "image/*"
                        },
                        files={
                            "image": (
                                safe_filename,
                                image_file,
                                image_mime_type
                            )
                        },
                        data={
                            "prompt": generation_prompt,
                            "mode": "image-to-image",
                            "strength": "0.95",
                            "model": "sd3.5-flash",
                            "output_format": "png"
                        },
                        timeout=(15, 600)
                    )
                else:
                    # Existing Kaggle/ngrok image-to-image integration.
                    response = requests.post(
                        f"{api_url}/generate",
                        headers={
                            "ngrok-skip-browser-warning": "true"
                        },
                        files={
                            "image": (
                                safe_filename,
                                image_file,
                                image_mime_type
                            )
                        },
                        data={
                            "room_type": str(room_type),
                            "style": str(style),
                            "budget": str(budget),
                            "color": color,
                            "prompt": user_prompt
                        },
                        timeout=(15, 600)
                    )

        if response.status_code != 200:
            service_message = ""
            try:
                error_payload = response.json()
                service_message = (
                    error_payload.get("error", {}).get("message")
                    if isinstance(error_payload.get("error"), dict)
                    else error_payload.get("message")
                ) or ""
            except (ValueError, AttributeError):
                service_message = response.text[:500]

            return jsonify({
                "status": "error",
                "message": (
                    service_message
                    or "AI generation service returned an error."
                ),
                "service_status": response.status_code
            }), (402 if response.status_code == 402 else 502)

        content_type = response.headers.get(
            "Content-Type", ""
        ).split(";", 1)[0].strip().lower()

        if not content_type.startswith("image/"):
            return jsonify({
                "status": "error",
                "message": (
                    "AI service did not return an image. "
                    "It may have returned an API error instead."
                )
            }), 502

        if not response.content:
            return jsonify({
                "status": "error",
                "message": "AI service returned an empty image."
            }), 502

        extension = mimetypes.guess_extension(content_type) or ".jpg"
        if extension == ".jpe":
            extension = ".jpg"

        os.makedirs(OUTPUT_FOLDER, exist_ok=True)

        generated_filename = (
            f"generated_design_{uuid.uuid4().hex}{extension}"
        )
        generated_path = os.path.join(
            OUTPUT_FOLDER,
            generated_filename
        )

        with open(generated_path, "wb") as output_file:
            output_file.write(response.content)

        image_base64 = base64.b64encode(
            response.content
        ).decode("ascii")

        image_data_uri = (
            f"data:{content_type};base64,{image_base64}"
        )

        is_classic_text_only = provider == "pollinations"
        notice = (
            "Generated with Pollinations Free Classic. This free endpoint "
            "creates a new room image from your design preferences; it does "
            "not use or edit the uploaded room photo. For true photo-based "
            "redesign, use an image-to-image provider such as your configured "
            "Kaggle workflow, or a Pollinations edit model with paid balance."
            if is_classic_text_only else ""
        )

        return jsonify({
            "status": "success",
            "message": "AI room design generated successfully",
            "notice": notice,
            "generation_mode": (
                "text-to-image" if is_classic_text_only else "image-to-image"
            ),
            "input": {
                "image_filename": safe_filename,
                "room_type": room_type,
                "style": style,
                "budget": budget,
                "color_palette": color_palette
            },
            "image": image_data_uri,
            "generated_image": image_data_uri,
            "image_url": image_data_uri,
            "generated_design": {
                "filename": generated_filename,
                "status": "completed"
            }
        }), 200

    except requests.Timeout:
        return jsonify({
            "status": "error",
            "message": "AI generation timed out. Please try again."
        }), 504

    except requests.RequestException:
        return jsonify({
            "status": "error",
            "message": (
                "Could not connect to the AI generation service."
            )
        }), 502

    except OSError:
        return jsonify({
            "status": "error",
            "message": "Could not read or save the image."
        }), 500
