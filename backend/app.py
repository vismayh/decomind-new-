
import os
from dotenv import load_dotenv

# Load .env from the backend folder
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))

from flask import Flask, jsonify
from flask_cors import CORS

from routes.upload_routes import upload_bp
from routes.design_routes import design_bp
from routes.analysis_routes import analysis_bp
from routes.recommendation_routes import recommendation_bp

app = Flask(__name__)

# Allow local and deployed React frontends
CORS(
    app,
    resources={
        r"/api/*": {
            "origins": [
                "http://localhost:5173",
                "http://127.0.0.1:5173",
                "https://decomind-frontend-one.vercel.app",
                "https://decomind-ai-frontend.vercel.app"
            ]
        }
    }
)

# Register API routes
app.register_blueprint(upload_bp)
app.register_blueprint(design_bp)
app.register_blueprint(analysis_bp)
app.register_blueprint(recommendation_bp)


@app.route("/")
def home():
    return jsonify({
        "project": "DECOMIND",
        "message": "DECOMIND backend is running successfully!",
        "status": "success"
    })


@app.route("/api/health")
def health():
    return jsonify({
        "status": "healthy",
        "backend": "Flask",
        "project": "DECOMIND"
    })


if __name__ == "__main__":
    app.run(debug=True)

