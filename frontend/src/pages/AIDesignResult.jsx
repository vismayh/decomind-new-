import { getImageBlob } from "../utils/imageStorage";
import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  Check,
  Download,
  Expand,
  Image as ImageIcon,
  Lightbulb,
  Palette,
  Share2,
  Sofa,
  Sparkles,
  WandSparkles,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import { processRoomAnalysis } from "../api";
import "./AIDesignResult.css";

const API_BASE = "https://decomind-new.onrender.com";
function StoredImage({ src, alt = "", ...props }) {
  const [resolvedSrc, setResolvedSrc] = useState("");

  useEffect(() => {
    let objectUrl = null;
    let cancelled = false;

    async function resolveImage() {
      if (!src) {
        setResolvedSrc("");
        return;
      }

      if (!src.startsWith("idb:")) {
        setResolvedSrc(src);
        return;
      }

      setResolvedSrc("");

      try {
        const blob = await getImageBlob(src.slice(4));

        if (!blob) {
          if (!cancelled) setResolvedSrc("");
          return;
        }

        objectUrl = URL.createObjectURL(blob);

        if (!cancelled) {
          setResolvedSrc(objectUrl);
        } else {
          URL.revokeObjectURL(objectUrl);
        }
      } catch (error) {
        console.error("Unable to load stored image:", error);
        if (!cancelled) setResolvedSrc("");
      }
    }

    resolveImage();

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  if (!resolvedSrc) return null;

  return <img {...props} src={resolvedSrc} alt={alt} />;
}

const DEFAULT_RECOMMENDATIONS = [
  {
    name: "Modern Lounge Sofa",
    category: "Seating",
    price: "â‚¹32,999",
    match: 95,
  },
  {
    name: "Minimal Oak Coffee Table",
    category: "Tables",
    price: "â‚¹8,499",
    match: 92,
  },
  {
    name: "Contemporary Floor Lamp",
    category: "Lighting",
    price: "â‚¹4,999",
    match: 89,
  },
];

function readStorage(key, fallback = null) {
  try {
    const value = sessionStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function getBrief() {
  return readStorage("decomindDesignBrief", {
    roomType: "Living Room",
    style: "Modern",
    budget: "â‚¹50,000 â€“ â‚¹1,00,000",
    colorPalette: "Warm Neutrals",
    lighting: "Natural daylight",
    furnitureDirection: "Smart mix",
    prompt: "",
  });
}

function getGeneratedImage() {
  return (
    sessionStorage.getItem("decomindGeneratedDesign") ||
    sessionStorage.getItem("generatedImage") ||
    sessionStorage.getItem("decomindGeneratedImage") ||
    sessionStorage.getItem("designImage") ||
    ""
  );
}

function formatRoom(value) {
  return (value || "Living Room")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function AIDesignResult() {
  const navigate = useNavigate();

  const [brief] = useState(getBrief);

  const [originalImage] = useState(
    () => sessionStorage.getItem("decomindRoomPreview") || ""
  );

  const [generatedImage, setGeneratedImage] = useState(getGeneratedImage);
  const [activeVersion, setActiveVersion] = useState("V1");
  const [activeImage, setActiveImage] = useState("after");
  const [lighting, setLighting] = useState("day");
  const [saved, setSaved] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [toast, setToast] = useState("");

  const [prompt, setPrompt] = useState(
    brief.prompt ||
      "Create a balanced, elegant and functional interior while keeping the room spacious."
  );

  const [recommendations, setRecommendations] = useState(
    DEFAULT_RECOMMENDATIONS
  );

  const [generating, setGenerating] = useState(false);
  const [roomAnalysis, setRoomAnalysis] = useState(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState("");

  const roomName = formatRoom(brief.roomType);

  const uploadedFilename =
    sessionStorage.getItem("decomindUploadedFilename") || "";

  const analysisOutputName = uploadedFilename.replace(/\.[^.]+$/, "");
const segmentationOverlayUrl = uploadedFilename
  ? `${API_BASE}/api/analysis/images/${encodeURIComponent(
      analysisOutputName
    )}/room_masks/room_segmentation_overlay.jpg`
  : "";

  const detectionImageUrl = uploadedFilename
    ? `${API_BASE}/api/analysis/images/${encodeURIComponent(
        analysisOutputName
      )}/yolo_detection.jpg`
    : "";

  const hasBefore = Boolean(originalImage);
  const hasAfter = Boolean(generatedImage);

  const currentImage =
    activeImage === "before"
      ? originalImage
      : generatedImage || originalImage;

  useEffect(() => {
    if (!toast) return undefined;

    const timer = setTimeout(() => setToast(""), 2800);

    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let cancelled = false;

    async function loadRoomAnalysis() {
      const filename = sessionStorage.getItem(
        "decomindUploadedFilename"
      );

      if (!filename) {
        setRoomAnalysis(null);
        setAnalysisError(
          "Upload a room image in Design Studio to analyse it."
        );
        return;
      }

      setAnalysisLoading(true);
      setAnalysisError("");

      try {
        const data = await processRoomAnalysis(filename);

        if (cancelled) return;

        if (data?.status !== "success" || !data?.analysis) {
          throw new Error(
            data?.message || "Room analysis returned no results."
          );
        }

        setRoomAnalysis(data.analysis);
      } catch (error) {
        if (!cancelled) {
          setAnalysisError(error.message || "Room analysis failed.");
        }
      } finally {
        if (!cancelled) {
          setAnalysisLoading(false);
        }
      }
    }

    loadRoomAnalysis();

    return () => {
      cancelled = true;
    };
  }, []);

 useEffect(() => {
  if (analysisLoading) return;

  let cancelled = false;

  async function loadRecommendations() {
      try {
        const response = await fetch(
          `${API_BASE}/api/recommendations`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
           body: JSON.stringify({
  room: brief.roomType,
  style: brief.style,
  budget: brief.budget,
  color_palette: brief.colorPalette,
  detected_objects: roomAnalysis?.detected_objects || [],
}),
          }
        );

        if (!response.ok) return;

        const data = await response.json();

        if (!cancelled && data?.recommendations?.length) {
          setRecommendations(
            data.recommendations.slice(0, 3).map((item, index) => ({
              name:
                item.title ||
                item.name ||
                `Recommended Furniture ${index + 1}`,
              category: item.categories || item.category || "Furniture",
              price: item.price_inr
                ? `â‚¹${Number(item.price_inr).toLocaleString("en-IN")}`
                : item.price
                  ? `â‚¹${item.price}`
                  : "View price",
              match: Math.max(86, 96 - index * 3),
              image: item.primary_image || item.image || null,
              url: item.url || null,
            }))
          );
        }
      } catch {
        // Keep the local recommendation cards if the API is unavailable.
      }
    }

    loadRecommendations();

    return () => {
      cancelled = true;
    };
  }, [brief, analysisLoading, roomAnalysis]);
  function showToast(message) {
    setToast(message);
  }

  function saveDesign() {
    try {
      const existing = JSON.parse(
        localStorage.getItem("decomindDesigns") || "[]"
      );

      const design = {
        id: `design-${Date.now()}`,
        version: activeVersion,
        createdAt: new Date().toISOString(),
        roomType: brief.roomType,
        style: brief.style,
        budget: brief.budget,
        colorPalette: brief.colorPalette,
        lighting: brief.lighting,
                image: generatedImage || originalImage || null,
        originalImage: originalImage || null,
        generatedImage: generatedImage || null,
        prompt,
      };

      localStorage.setItem(
        "decomindDesigns",
        JSON.stringify([design, ...existing])
      );

      setSaved(true);
      showToast("Design saved to My Designs");
    } catch {
      showToast("Unable to save this design");
    }
  }

  async function shareDesign() {
    const shareData = {
      title: "My DECOMIND Interior Design",
      text: `${roomName} redesigned in ${brief.style} style using DECOMIND.`,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(
          `${shareData.title}\n${shareData.text}`
        );

        showToast("Design details copied to clipboard");
      }
    } catch {
      showToast("Sharing was cancelled");
    }
  }

  function downloadDesign() {
    const image = generatedImage || originalImage;

    if (!image) {
      showToast("No image is available to download yet");
      return;
    }

    try {
      const link = document.createElement("a");

      link.href = image;
      link.download = `decomind-${roomName
        .toLowerCase()
        .replaceAll(" ", "-")}-${activeVersion}.png`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      showToast("Download started");
    } catch {
      showToast("Download is not available for this image");
    }
  }

  async function regenerateDesign() {
    const filename = sessionStorage.getItem(
      "decomindUploadedFilename"
    );

    if (!filename) {
      showToast(
        "Please return to Design Studio and upload a room image first"
      );
      return;
    }

    setGenerating(true);

    try {
      const response = await fetch(
        `${API_BASE}/api/design/generate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            image_filename: filename,
            room_type: brief.roomType,
            style: brief.style,
            budget: brief.budget,
            color_palette: brief.colorPalette,
            lighting: brief.lighting,
            prompt,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        showToast(
          data.message || "The design request could not be sent"
        );
      } else if (
        data?.image ||
        data?.generated_image ||
        data?.image_url
      ) {
        const image =
          data.image || data.generated_image || data.image_url;

        sessionStorage.setItem("decomindGeneratedDesign", image);
        setGeneratedImage(image);

        setActiveVersion((version) =>
          version === "V1" ? "V2" : "V3"
        );

        setActiveImage("after");
        showToast(data.notice || "New design received");
      } else {
        showToast(
          data.message ||
            "Request sent. Connect your AI model to receive a generated image."
        );
      }
    } catch {
      showToast(
        "AI generation is not connected yet. Your existing preview is unchanged."
      );
    } finally {
      setGenerating(false);
    }
  }

  useEffect(() => {
  if (
    sessionStorage.getItem("decomindAutoGeneratePending") !== "true"
  ) {
    return;
  }

  // Remove the flag first to prevent duplicate generation.
  sessionStorage.removeItem("decomindAutoGeneratePending");

  regenerateDesign();
}, []);

  const details = [
    ["Room type", roomName],
    ["Interior style", brief.style || "Modern"],
    ["Budget range", brief.budget || "Not specified"],
    ["Colour palette", brief.colorPalette || "Warm Neutrals"],
    ["Lighting", brief.lighting || "Natural daylight"],
    ["Furniture", brief.furnitureDirection || "Smart mix"],
  ];

  const suggestions = [
    "Use a consistent palette of warm, complementary tones.",
    "Keep clear walking paths between the main furniture pieces.",
    "Layer ambient and task lighting for a more comfortable room.",
    "Choose furniture proportions that preserve the sense of space.",
  ];

  const segmentationMasks = [
  { label: "Wall", file: "wall_color_mask.png" },
  { label: "Floor", file: "floor_color_mask.png" },
  { label: "Ceiling", file: "ceiling_color_mask.png" },
  { label: "Window", file: "windowpane_color_mask.png" },
  { label: "Bed", file: "bed_color_mask.png" },
  { label: "Chair", file: "chair_color_mask.png" },
  { label: "Table", file: "table_color_mask.png" },
  { label: "Sofa", file: "sofa_color_mask.png" },
];

  return (
    <DashboardLayout>
      <div className="ai-result-page">
        <div className="ar-page-header">
          <div>
            <div className="ar-eyebrow">
              <Sparkles size={14} />
              DECOMIND DESIGN STUDIO
            </div>

            <h1>Your AI Design Result</h1>

            <p>
              Explore your room concept, review your preferences, and refine
              the design at your own pace.
            </p>
          </div>

          <div className="ar-header-actions">
            <button
              className="ar-button ar-button-light"
              onClick={saveDesign}
            >
              {saved ? <Check size={16} /> : <Bookmark size={16} />}
              {saved ? "Saved" : "Save Design"}
            </button>

            <button
              className="ar-button ar-button-light"
              onClick={downloadDesign}
            >
              <Download size={16} />
              Download
            </button>

            <button
              className="ar-button ar-button-primary"
              onClick={shareDesign}
            >
              <Share2 size={16} />
              Share
            </button>
          </div>
        </div>

        <section className="ar-workspace">
          <div className="ar-gallery-card">
            <div className="ar-card-heading">
              <div>
                <span className="ar-kicker">ROOM VISUALISATION</span>
                <h2>Before &amp; After</h2>
              </div>

              <button
                className="ar-expand"
                onClick={() => setFullscreen(true)}
                title="Open image preview"
              >
                <Expand size={17} />
              </button>
            </div>

            <div className="ar-comparison-grid">
              <div className="ar-room-panel">
                <div className="ar-image-heading">
                  <span className="ar-image-dot ar-dot-before" />
                  Original Room
                </div>

                <div className="ar-room-image">
                  {hasBefore ? (
                   <StoredImage src={originalImage} alt="Original room" />
                  ) : (
                    <div className="ar-image-empty">
                      <ImageIcon size={30} />
                      <strong>No original image</strong>
                      <span>
                        Upload a room image in Design Studio.
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="ar-room-panel">
                <div className="ar-image-heading">
                  <span className="ar-image-dot ar-dot-after" />
                  AI Design

                  <span className="ar-preview-label">
                    {hasAfter ? "Generated" : "Preview"}
                  </span>
                </div>

                <div className="ar-room-image">
                  {hasAfter ? (
                    <img
                      src={generatedImage}
                      alt="AI redesigned room"
                    />
                  ) : hasBefore ? (
                    <div className="ar-image-placeholder">
                     <StoredImage
  src={originalImage}
  alt="Room image preview"
/>

                      <div className="ar-image-placeholder-overlay">
                        <Sparkles size={25} />
                        <strong>Your redesign will appear here</strong>
                        <span>
                          The AI model can be connected later.
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="ar-image-empty">
                      <Sparkles size={30} />
                      <strong>Design preview</strong>
                      <span>
                        Your generated room will appear here.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="ar-gallery-footer">
              <div>
                <span className="ar-kicker">CURRENT VERSION</span>

                <div className="ar-version-pills">
                  {["V1", "V2", "V3"].map((version) => (
                    <button
                      key={version}
                      className={
                        activeVersion === version ? "active" : ""
                      }
                      onClick={() => setActiveVersion(version)}
                    >
                      {version}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ar-view-toggle">
                <button
                  className={
                    activeImage === "before" ? "active" : ""
                  }
                  onClick={() => setActiveImage("before")}
                >
                  Original
                </button>

                <button
                  className={
                    activeImage === "after" ? "active" : ""
                  }
                  onClick={() => setActiveImage("after")}
                >
                  AI Design
                </button>
              </div>
            </div>

            <div className="ar-thumbnails">
              <button
                className={
                  activeImage === "before" ? "active" : ""
                }
                onClick={() => setActiveImage("before")}
              >
                {hasBefore ? (
                <StoredImage src={originalImage} alt="" />
                ) : (
                  <ImageIcon size={20} />
                )}

                <span>Original</span>
              </button>

              <button
                className={
                  activeImage === "after" ? "active" : ""
                }
                onClick={() => setActiveImage("after")}
              >
                {hasAfter ? (
                  <img src={generatedImage} alt="" />
                ) : (
                  <div className="ar-thumb-empty">
                    <Sparkles size={20} />
                  </div>
                )}

                <span>
                  {hasAfter ? "AI Design" : "Design Preview"}
                </span>
              </button>

              <button onClick={() => navigate("/design-studio")}>
                <div className="ar-thumb-empty">
                  <WandSparkles size={20} />
                </div>
                <span>New variation</span>
              </button>
            </div>
          </div>

          <aside className="ar-details-card">
            <div className="ar-card-heading">
              <div>
                <span className="ar-kicker">YOUR PREFERENCES</span>
                <h2>Design Details</h2>
              </div>

              <Palette size={20} />
            </div>

            <div className="ar-details-list">
              {details.map(([label, value]) => (
                <div className="ar-detail-row" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>

            <div className="ar-palette-block">
              <span>Selected palette</span>
              <strong>
                {brief.colorPalette || "Warm Neutrals"}
              </strong>

              <div className="ar-colour-swatches">
                {[
                  "#D7C8B4",
                  "#A8AA91",
                  "#F0E8DB",
                  "#777D63",
                  "#665448",
                ].map((colour) => (
                  <span
                    key={colour}
                    style={{ backgroundColor: colour }}
                    title={colour}
                  />
                ))}
              </div>
            </div>

            <button
              className="ar-button ar-button-primary ar-edit-button"
              onClick={() => navigate("/design-studio")}
            >
              Edit Design Brief
              <ArrowRight size={16} />
            </button>
          </aside>
        </section>

        <section className="ar-bottom-grid">
          <div className="ar-panel">
            <div className="ar-section-title">
              <div className="ar-section-icon">
                <Sparkles size={18} />
              </div>

              <div>
                <span className="ar-kicker">DESIGN INSIGHTS</span>
                <h2>AI Analysis &amp; Suggestions</h2>
              </div>
            </div>

            <p className="ar-muted-copy">
              {analysisLoading
                ? "Analysing your uploaded room with object detection and segmentation. This may take a few minutes."
                : analysisError
                  ? analysisError
                  : roomAnalysis
                    ? "Room analysis completed using the DECOMIND detection and segmentation pipeline."
                    : "Upload a room image in Design Studio to view its analysis."}
            </p>

            {roomAnalysis && (
              <div className="ar-suggestion-list">
                <div className="ar-suggestion">
                  <span>
                    <Check size={14} />
                  </span>

                  <p>
                    <strong>Detected furniture:</strong>{" "}
                    {roomAnalysis.detected_objects?.length
                      ? [
                          ...new Set(roomAnalysis.detected_objects),
                        ].join(", ")
                      : "No objects detected"}
                  </p>
                </div>

                <div className="ar-suggestion">
                  <span>
                    <Check size={14} />
                  </span>

                  <p>
                    <strong>Room segmentation:</strong>{" "}
                    {roomAnalysis.segmentation?.detected_classes?.length
                      ? roomAnalysis.segmentation.detected_classes.join(
                          ", "
                        )
                      : "No room classes returned"}
                  </p>
                </div>

                <div className="ar-suggestion">
                  <span>
                    <Check size={14} />
                  </span>

                  <p>
                    <strong>Analysis status:</strong>{" "}
                    {roomAnalysis.model_status || "Completed"}
                  </p>
                </div>
              </div>
            )}

            {detectionImageUrl && (
              <div style={{ marginTop: "20px" }}>
                <h3
                  style={{
                    color: "#244b3b",
                    fontSize: "17px",
                    fontWeight: 600,
                    marginBottom: "10px",
                  }}
                >
                  Object Detection
                </h3>


                <p
                  style={{
                    marginBottom: "12px",
                    color: "#666",
                    fontSize: "13px",
                  }}
                >
                  Detected furniture and objects identified by the AI model.
                </p>

                <img
                  src={detectionImageUrl}
                  alt="YOLO object detection results"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                  style={{
                    display: "block",
                    width: "100%",
                    maxWidth: "650px",
                    height: "auto",
                    borderRadius: "10px",
                    border: "1px solid #e2e6df",
                    objectFit: "contain",
                  }}
                />
              </div>
            )}

            {roomAnalysis && (
              <div style={{ marginTop: "24px" }}>
                <h3
                  style={{
                    color: "#244b3b",
                    fontSize: "17px",
                    fontWeight: 600,
                    marginBottom: "8px",
                  }}
                >
                  Room Segmentation
                </h3>
{segmentationOverlayUrl && (
  <div style={{ marginBottom: "20px" }}>
    <p
      style={{
        color: "#666",
        fontSize: "13px",
        marginBottom: "10px",
      }}
    >
      Combined colour overlay of detected room surfaces and furniture.
    </p>

    <img
      src={segmentationOverlayUrl}
      alt="Combined room segmentation overlay"
      onError={(event) => {
        event.currentTarget.style.display = "none";
      }}
      style={{
        display: "block",
        width: "100%",
        maxWidth: "650px",
        height: "auto",
        borderRadius: "10px",
        border: "1px solid #e2e6df",
        objectFit: "contain",
      }}
    />
  </div>
)}

                <p
                  style={{
                    color: "#666",
                    fontSize: "13px",
                    marginBottom: "14px",
                  }}
                >
                  Visual masks generated by the room segmentation model.
                </p>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(130px, 1fr))",
                    gap: "14px",
                  }}
                >
                  {segmentationMasks.map(({ label, file }) => {
                    const maskUrl = `${API_BASE}/api/analysis/images/${encodeURIComponent(
  analysisOutputName
)}/room_masks/${encodeURIComponent(file)}`;

                    return (
                      <div
                        key={file}
                        style={{
                          minWidth: 0,
                          padding: "10px",
                          border: "1px solid #e2e6df",
                          borderRadius: "10px",
                          background: "#fff",
                        }}
                      >
                        <img
                          src={maskUrl}
                          alt={`${label} segmentation mask`}
                          onError={(event) => {
                            event.currentTarget.parentElement.style.display =
                              "none";
                          }}
                          style={{
                            display: "block",
                            width: "100%",
                            height: "110px",
                            objectFit: "contain",
                            borderRadius: "6px",
                            background: "#f5f4ee",
                          }}
                        />

                        <p
                          style={{
                            margin: "8px 0 0",
                            textAlign: "center",
                            color: "#244b3b",
                            fontSize: "13px",
                            fontWeight: 500,
                            textTransform: "capitalize",
                          }}
                        >
                          {label}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {analysisLoading && (
              <div className="ar-suggestion">
                <span>â€¦</span>
                <p>
                  Loading analysis results. Please keep this page open.
                </p>
              </div>
            )}

            <div className="ar-suggestion-list">
              {suggestions.map((suggestion) => (
                <div
                  key={suggestion}
                  className="ar-suggestion"
                >
                  <span>
                    <Check size={14} />
                  </span>
                  <p>{suggestion}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="ar-panel ar-summary-panel">
            <div className="ar-section-title">
              <div className="ar-section-icon">
                <Lightbulb size={18} />
              </div>

              <div>
                <span className="ar-kicker">AT A GLANCE</span>
                <h2>Design Summary</h2>
              </div>
            </div>

            <div className="ar-summary-list">
              <div>
                <span>Room</span>
                <strong>{roomName}</strong>
              </div>

              <div>
                <span>Style direction</span>
                <strong>{brief.style || "Modern"}</strong>
              </div>

              <div>
                <span>Budget</span>
                <strong>{brief.budget || "Not specified"}</strong>
              </div>

              <div>
                <span>Image status</span>
                <strong>
                  {hasAfter
                    ? "Generated image available"
                    : "Preview only"}
                </strong>
              </div>
            </div>
          </div>
        </section>

        <section className="ar-next-step">
          <div className="ar-next-icon">
            <Sofa size={23} />
          </div>

          <div className="ar-next-copy">
            <span className="ar-kicker">YOUR NEXT STEP</span>
            <h2>Bring your design to life</h2>

            <p>
              Explore furniture recommendations that suit your room, style,
              palette and budget.
            </p>
          </div>

          <button
            className="ar-button ar-button-primary"
            onClick={() => navigate("/recommendations")}
          >
            View Recommendations
            <ArrowRight size={16} />
          </button>
        </section>

        <section className="ar-furniture-section">
          <div className="ar-card-heading">
            <div>
              <span className="ar-kicker">FURNITURE DISCOVERY</span>
              <h2>Recommended for your room</h2>
            </div>

            <button
              className="ar-link-button"
              onClick={() => navigate("/recommendations")}
            >
              View all <ArrowRight size={15} />
            </button>
          </div>

          <div className="ar-furniture-grid">
            {recommendations.map((item, index) => (
              <article
                className="ar-product-card"
                key={`${item.name}-${index}`}
              >
                <div className={`ar-product-image ar-product-${index + 1}`}>
                  {item.image ? (
                    <img src={item.image} alt={item.name} />
                  ) : (
                    <Sofa size={34} />
                  )}

                  <span>{item.match}% match</span>
                </div>

                <div className="ar-product-info">
                  <span>{item.category}</span>
                  <h3>{item.name}</h3>
                  <strong>{item.price}</strong>

                  <button
                    className="ar-product-button"
                    onClick={() =>
                      item.url
                        ? window.open(
                            item.url,
                            "_blank",
                            "noopener,noreferrer"
                          )
                        : navigate("/recommendations")
                    }
                  >
                    View product <ArrowRight size={14} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="ar-refine-panel">
          <div>
            <span className="ar-kicker">DESIGN CONTROL</span>
            <h2>Want to refine your concept?</h2>

            <p>
              Describe the changes you want. Once your AI model is connected,
              this prompt can be sent with your design request.
            </p>
          </div>

          <div className="ar-prompt-area">
            <textarea
              value={prompt}
              maxLength={500}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="Describe the changes you want..."
            />

            <div className="ar-prompt-footer">
              <span>{prompt.length}/500</span>

              <button
                className="ar-button ar-button-primary"
                onClick={regenerateDesign}
                disabled={generating}
              >
                <WandSparkles size={16} />
                {generating
                  ? "Sending request..."
                  : "Regenerate Design"}
              </button>
            </div>
          </div>
        </section>
      </div>

      {fullscreen && (
        <div
          className="ar-fullscreen"
          onClick={() => setFullscreen(false)}
        >
          <button
            className="ar-fullscreen-close"
            onClick={() => setFullscreen(false)}
            aria-label="Close image preview"
          >
            <X size={23} />
          </button>

          <div
            className="ar-fullscreen-image"
            onClick={(event) => event.stopPropagation()}
          >
            {currentImage ? (
             <StoredImage
  src={currentImage}
  alt="Room preview enlarged"
/>
            ) : (
              <p>No image is available yet.</p>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div className="ar-toast">
          <Check size={16} />
          {toast}
        </div>
      )}
    </DashboardLayout>
  );
}
