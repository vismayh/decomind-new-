import json
import os
import sys
import traceback

def main():
    if len(sys.argv) != 3:
        print(json.dumps({
            "success": False,
            "error": "Usage: run_analysis.py IMAGE_PATH OUTPUT_FOLDER"
        }))
        return 2

    image_path = os.path.abspath(sys.argv[1])
    output_folder = os.path.abspath(sys.argv[2])

    if not os.path.isfile(image_path):
        print(json.dumps({
            "success": False,
            "error": "Input image not found"
        }))
        return 2

    detection_dir = os.path.dirname(os.path.abspath(__file__))
    sys.path.insert(0, detection_dir)

    try:
        from member2_pipeline import Member2Pipeline

        pipeline = Member2Pipeline()
        result = pipeline.process(image_path, output_folder)

        print("DECOMIND_M2_RESULT=" + json.dumps(result))
        return 0

    except Exception as exc:
        print("DECOMIND_M2_ERROR=" + str(exc), file=sys.stderr)
        traceback.print_exc(file=sys.stderr)
        return 1

if __name__ == "__main__":
    raise SystemExit(main())
