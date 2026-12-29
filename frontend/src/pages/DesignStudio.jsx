
import { saveImageBlob } from "../utils/imageStorage";
import React, { useRef, useState, useEffect } from "react";
import {
  ArrowRight,
  ChevronDown,
  CloudUpload,
  Image as ImageIcon,
  Palette,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import "./DesignStudio.css";

const API_BASE = "https://decomind-new.onrender.com";

const sampleRooms = [
  { name: "Living Room", image: "/sample-room-1.jpg" },
  { name: "Bedroom", image: "/sample-room-2.jpg" },
  { name: "Modern Living", image: "/sample-room-3.jpg" },
  { name: "Kitchen", image: "/sample-room-4.jpg" },
];

const palettes = [
  "#426b58",
  "#d4b995",
  "#c9ad88",
  "#8d7258",
  "#b0a18c",
  "#ffb995",
];

function DesignStudio() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const imageRef = useRef(null);

  const [image, setImage] = useState(null);
  const [roomType, setRoomType] = useState("Living Room");
  const [style, setStyle] = useState("Modern");
  const [budget, setBudget] = useState("â‚¹ 50,000 â€“ â‚¹ 1,00,000");
  const [selectedColor, setSelectedColor] = useState(palettes[0]);
  const [customColor, setCustomColor] = useState("#426b58");
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [notes, setNotes] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (imageRef.current?.preview?.startsWith("blob:")) {
        URL.revokeObjectURL(imageRef.current.preview);
      }
    };
  }, []);

  const handleFile = (file) => {
    if (!file) return;

    setError("");

    if (!file.type.startsWith("image/")) {
      setError("Please choose a valid image file.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Image size must be below 10 MB.");
      return;
    }

    if (imageRef.current?.preview?.startsWith("blob:")) {
      URL.revokeObjectURL(imageRef.current.preview);
    }

    const preview = URL.createObjectURL(file);
    const nextImage = {
      file,
      preview,
      name: file.name,
    };

    imageRef.current = nextImage;
    setImage(nextImage);
  };

  const chooseSample = async (sample) => {
    try {
      setError("");

      const response = await fetch(sample.image);

      if (!response.ok) {
        throw new Error("Sample image could not be loaded.");
      }

      const blob = await response.blob();

      const file = new File(
        [blob],
        `${sample.name.replace(/\s+/g, "-")}.jpg`,
        { type: blob.type || "image/jpeg" }
      );

      handleFile(file);
    } catch {
      setError(
        "Add the sample images to your public folder, or upload your own room photo."
      );
    }
  };




const handleGenerate = async () => {
  if (!image) {
    setError("Please upload a room image first.");
    return;
  }

  setError("");
  setGenerating(true);

  const paletteNames = {
    "#426b58": "Botanical Green",
    "#d4b995": "Warm Beige",
    "#c9ad88": "Natural Oak",
    "#8d7258": "Earthy Brown",
    "#b0a18c": "Warm Neutrals",
    "#ffb995": "Soft Peach",
  };

  const designBrief = {
    roomType,
    style,
    budget,
    colorPalette:
      paletteNames[selectedColor.toLowerCase()] || selectedColor,
    lighting: "Natural daylight",
    furnitureDirection: "Smart mix",
    preserveExistingFurniture: true,
    emptyRoomMode: false,
    prompt: notes,
    generatedAt: new Date().toISOString(),
  };

  try {
    const formData = new FormData();

    formData.append("image", image.file);
    formData.append("room_type", roomType);
    formData.append("style", style);
    formData.append("budget", String(budget));
    formData.append("primary_color", selectedColor);

    const response = await fetch(`${API_BASE}/api/upload`, {
      method: "POST",
      body: formData,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Room upload failed.");
    }

    const uploadedFilename =
      data.image?.filename || data.filename;

    if (!uploadedFilename) {
      throw new Error(
        "Upload succeeded, but the backend did not return an image filename."
      );
    }

    sessionStorage.setItem(
      "decomindDesignBrief",
      JSON.stringify(designBrief)
    );

    const originalImageId = `original-${Date.now()}`;

await saveImageBlob(originalImageId, image.file);

sessionStorage.setItem(
  "decomindRoomPreview",
  `idb:${originalImageId}`
);

    sessionStorage.setItem(
  "decomindUploadedFilename",
  uploadedFilename
);

sessionStorage.setItem("decomindAutoGeneratePending", "true");

navigate("/ai-design-result");
  } catch (err) {
    console.error("Design submission error:", err);
    setError(
      err.message ||
        "Unable to upload your room image. Please try again."
    );
  } finally {
    setGenerating(false);
  }
};




  return (
    <DashboardLayout>
      <div className="ds-page">
        <div className="ds-content">
          {/* DESIGN STUDIO BANNER */}
          <section className="ds-banner">
            <div className="ds-banner-copy">
              <div className="ds-banner-title">
                <Sparkles size={34} strokeWidth={1.5} />
                <h1>Design Studio</h1>
              </div>

              <p>
                Transform your space with AI. Upload your room image, set
                your preferences
                <br className="ds-desktop-break" /> and get a stunning
                redesign.
              </p>
            </div>

            <div className="ds-banner-message">
              Better Spaces
              <br />
              Happier You
            </div>
          </section>

          {/* TWO-PANEL WORKSPACE */}
          <main className="ds-workspace">
            {/* LEFT: IMAGE UPLOAD */}
            <section className="ds-panel ds-upload-panel">
              <div className="ds-panel-heading">
                <span className="ds-heading-icon">
                  <ImageIcon size={24} />
                </span>

                <div>
                  <h2>1. Upload Room Image</h2>
                  <p>
                    Upload a clear photo of your room for best results.
                  </p>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(event) => {
                  handleFile(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />

              <div
                className={`ds-dropzone ${
                  image ? "ds-has-image" : ""
                }`}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  handleFile(event.dataTransfer.files?.[0]);
                }}
                onClick={() => {
                  if (!image) fileInputRef.current?.click();
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (
                    !image &&
                    (event.key === "Enter" || event.key === " ")
                  ) {
                    event.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
              >
                {image ? (
                  <div className="ds-image-preview">
                    <img
                      src={image.preview}
                      alt="Uploaded room preview"
                    />

                    <div className="ds-image-actions">
                      <span title={image.name}>{image.name}</span>

                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();

                          if (
                            imageRef.current?.preview?.startsWith("blob:")
                          ) {
                            URL.revokeObjectURL(
                              imageRef.current.preview
                            );
                          }

                          imageRef.current = null;
                          setImage(null);
                          setError("");
                        }}
                      >
                        <X size={15} />
                        Remove
                      </button>

                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          fileInputRef.current?.click();
                        }}
                      >
                        Change
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <CloudUpload
                      className="ds-cloud-icon"
                      size={56}
                    />

                    <h3>Drag and drop your image here</h3>
                    <p>or click to browse</p>

                    <button
                      type="button"
                      className="ds-browse-button"
                      onClick={(event) => {
                        event.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                    >
                      <ImageIcon size={15} />
                      Browse Files
                    </button>

                    <small>
                      Supported formats: JPG, PNG, JPEG (Max 10MB)
                    </small>
                  </>
                )}
              </div>

              {error && (
                <p className="ds-error" role="alert">
                  {error}
                </p>
              )}

            </section>

            {/* RIGHT: DESIGN PREFERENCES */}
            <section className="ds-panel ds-preferences-panel">
              <div className="ds-panel-heading ds-preferences-heading">
                <span className="ds-heading-icon">
                  <Settings size={24} />
                </span>

                <div>
                  <h2>Design Preferences</h2>
                  <p>Personalize your room redesign.</p>
                </div>
              </div>

              <div className="ds-field">
                <label htmlFor="ds-room-type">Room Type</label>

                <div className="ds-select-wrap">
                  <select
                    id="ds-room-type"
                    value={roomType}
                    onChange={(event) =>
                      setRoomType(event.target.value)
                    }
                  >
                    <option>Living Room</option>
                    <option>Bedroom</option>
                    <option>Kitchen</option>
                    <option>Office</option>
                    <option>Dining Room</option>
                    <option>Bathroom</option>
                  </select>

                  <ChevronDown size={17} />
                </div>
              </div>

              <div className="ds-field">
                <label htmlFor="ds-style">Interior Style</label>

                <div className="ds-select-wrap">
                  <select
                    id="ds-style"
                    value={style}
                    onChange={(event) => setStyle(event.target.value)}
                  >
                    <option>Modern</option>
                    <option>Minimalist</option>
                    <option>Luxury</option>
                    <option>Scandinavian</option>
                    <option>Traditional</option>
                    <option>Industrial</option>
                    <option>Bohemian</option>
                  </select>

                  <ChevronDown size={17} />
                </div>
              </div>

              <div className="ds-field">
                <label htmlFor="ds-budget">Budget Range</label>

                <div className="ds-select-wrap">
                  <select
                    id="ds-budget"
                    value={budget}
                    onChange={(event) => setBudget(event.target.value)}
                  >
                    <option>Under â‚¹ 25,000</option>
                    <option>â‚¹ 25,000 â€“ â‚¹ 50,000</option>
                    <option>â‚¹ 50,000 â€“ â‚¹ 1,00,000</option>
                    <option>â‚¹ 1,00,000+</option>
                  </select>

                  <ChevronDown size={17} />
                </div>
              </div>

              <div className="ds-field ds-color-field">
                <label>Color Palette</label>

                <div className="ds-colors">
                  {palettes.map((color) => (
                    <button
                      type="button"
                      key={color}
                      aria-label={`Choose color ${color}`}
                      aria-pressed={selectedColor === color}
                      className={`ds-color ${
                        selectedColor === color
                          ? "ds-color-selected"
                          : ""
                      }`}
                      style={{ backgroundColor: color }}
                      onClick={() => setSelectedColor(color)}
                    />
                  ))}

                  <button
                    type="button"
                    className="ds-custom-color"
                    onClick={() =>
                      setShowColorPicker((visible) => !visible)
                    }
                  >
                    <span>ï¼‹</span>
                    Add custom color
                  </button>

                  {showColorPicker && (
                    <input
                      className="ds-color-picker"
                      type="color"
                      value={customColor}
                      aria-label="Choose custom color"
                      onChange={(event) => {
                        setCustomColor(event.target.value);
                        setSelectedColor(event.target.value);
                      }}
                    />
                  )}
                </div>
              </div>

              <div className="ds-field ds-notes-field">
                <label htmlFor="ds-notes">
                  Additional Notes <span>(Optional)</span>
                </label>

                <textarea
                  id="ds-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="e.g. more storage, bright and airy, etc."
                  maxLength={500}
                />
              </div>

              <button
                type="button"
                className="ds-generate-button"
                onClick={handleGenerate}
                disabled={generating}
              >
                <Sparkles size={20} />

                {generating
                  ? "Generating Design..."
                  : "Generate Design"}

                {!generating && <ArrowRight size={20} />}
              </button>
            </section>
          </main>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default DesignStudio;

