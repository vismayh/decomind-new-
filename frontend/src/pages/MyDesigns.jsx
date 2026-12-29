import { getImageBlob } from "../utils/imageStorage";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, Plus, Trash2, Palette, Clock3, Image as ImageIcon,
  Heart, ShoppingCart, Download, Search, GitCompareArrows,
  Wallet, Pencil, ExternalLink, X, Check,
} from "lucide-react";
import "./MyDesigns.css";
import DashboardLayout from "../components/DashboardLayout";

const KEYS = {
  designs: "decomindDesigns",
  downloads: "decomindDownloadedImages",
  favourites: "decomindFavouriteFurniture",
  cart: "decomindCart",
  preferences: "decomindRoomPreferences",
};

function readStorage(key, fallback = []) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function saveStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Unable to save ${key}`, error);
  }
}

/* Supports existing image fields and common saved-image formats. */
function getImage(item) {
  if (!item || typeof item !== "object") return "";

  const candidates = [
    item.image,
    item.generatedImage,
    item.generated_image,
    item.imageUrl,
    item.image_url,
    item.roomImage,
    item.originalImage,
    item.originalRoomImage,
    item.previewImage,
    item.preview,
    item.url,
    item.src,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate.trim();
    }

    if (
      candidate &&
      typeof candidate === "object" &&
      typeof candidate.url === "string" &&
      candidate.url.trim()
    ) {
      return candidate.url.trim();
    }
  }

  return "";
}

function formatDate(date) {
  if (!date) return "Saved design";

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? "Saved design"
    : parsed.toLocaleDateString();
}

/* Broken or unavailable images show a fallback instead of a broken icon. */
function SafeImage({ src, alt, className, fallbackClassName }) {
  const [failed, setFailed] = useState(false);
  const [resolvedSrc, setResolvedSrc] = useState("");

  useEffect(() => {
    let cancelled = false;
    let objectUrl = null;

    setFailed(false);
    setResolvedSrc("");

    async function resolveImage() {
      if (!src) {
        setFailed(true);
        return;
      }

      if (!src.startsWith("idb:")) {
        setResolvedSrc(src);
        return;
      }

      try {
        const blob = await getImageBlob(src.slice(4));

        if (!blob) {
          if (!cancelled) setFailed(true);
          return;
        }

        objectUrl = URL.createObjectURL(blob);

        if (!cancelled) {
          setResolvedSrc(objectUrl);
        } else {
          URL.revokeObjectURL(objectUrl);
        }
      } catch (error) {
        console.error("Unable to load saved design image:", error);
        if (!cancelled) setFailed(true);
      }
    }

    resolveImage();

    return () => {
      cancelled = true;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [src]);

  if (!resolvedSrc || failed) {
    return (
      <div
        className={
          fallbackClassName || "my-designs-placeholder"
        }
      >
        <ImageIcon size={30} />
        <span>Image preview unavailable</span>
      </div>
    );
  }

  return (
    <img
      className={className}
      src={resolvedSrc}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}
function MyDesigns() {
  const navigate = useNavigate();

  const [designs, setDesigns] = useState(() =>
    readStorage(KEYS.designs)
  );

  const [downloads, setDownloads] = useState(() =>
    readStorage(KEYS.downloads)
  );

  const [favourites, setFavourites] = useState(() =>
    readStorage(KEYS.favourites)
  );

  const [cart, setCart] = useState(() =>
    readStorage(KEYS.cart)
  );

  const [preferences, setPreferences] = useState(() =>
    readStorage(KEYS.preferences, {
      roomType: "Living Room",
      style: "Modern",
      colorPalette: "Sage Green",
      budget: 50000,
    })
  );

  const [activeTab, setActiveTab] = useState("designs");
  const [search, setSearch] = useState("");
  const [selectedDesign, setSelectedDesign] = useState(null);
  const [editingPreferences, setEditingPreferences] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => saveStorage(KEYS.designs, designs), [designs]);
  useEffect(() => saveStorage(KEYS.downloads, downloads), [downloads]);
  useEffect(() => saveStorage(KEYS.favourites, favourites), [favourites]);
  useEffect(() => saveStorage(KEYS.cart, cart), [cart]);
  useEffect(() => saveStorage(KEYS.preferences, preferences), [preferences]);

  const filteredDesigns = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return designs;

    return designs.filter((design) =>
      `${design.roomType || design.room || ""} ${design.style || ""}`
        .toLowerCase()
        .includes(term)
    );
  }, [designs, search]);

  const cartTotal = cart.reduce(
    (sum, item) =>
      sum +
      (Number(item.price) || 0) *
      (Number(item.quantity) || 1),
    0
  );

  const budget = Number(preferences.budget) || 0;
  const remainingBudget = budget - cartTotal;

  const budgetPercent =
    budget > 0
      ? Math.min(100, (cartTotal / budget) * 100)
      : 0;

  function showNotice(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2800);
  }

  function deleteDesign(id) {
    if (!window.confirm("Delete this saved design?")) return;

    setDesigns((current) =>
      current.filter((design) => design.id !== id)
    );

    if (selectedDesign?.id === id) {
      setSelectedDesign(null);
    }

    showNotice("Design removed.");
  }

  function openDesign(design) {
    sessionStorage.setItem(
      "decomindDesignBrief",
      JSON.stringify({
        roomType: design.roomType || design.room || "",
        style: design.style || "Modern",
        budget: design.budget ?? "",
        colorPalette: design.colorPalette || "",
        ...design,
      })
    );

    navigate("/ai-design-result");
  }

  function downloadImage(item) {
    const image = getImage(item);

    if (!image) {
      showNotice("No image is available to download.");
      return;
    }

    const link = document.createElement("a");

    link.href = image;
    link.download = `${
      item.roomType || item.name || "decomind-design"
    }.png`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    document.body.appendChild(link);
    link.click();
    link.remove();

    const record = {
      id: item.id || `${Date.now()}`,
      name: item.roomType || item.name || "Room Design",
      image,
      createdAt: new Date().toISOString(),
    };

    setDownloads((current) => [
      record,
      ...current.filter((entry) => entry.id !== record.id),
    ]);

    showNotice("Download started.");
  }

  function toggleFavourite(item) {
    const id = item.id;

    if (id == null) {
      showNotice("This item needs an ID to save as a favourite.");
      return;
    }

    const exists = favourites.some((entry) => entry.id === id);

    setFavourites((current) =>
      exists
        ? current.filter((entry) => entry.id !== id)
        : [...current, item]
    );

    showNotice(
      exists
        ? "Removed from favourites."
        : "Added to favourites."
    );
  }

  function addToCart(item) {
    if (item.id == null) {
      showNotice("This product needs an ID before it can be added.");
      return;
    }

    setCart((current) => {
      const exists = current.find((entry) => entry.id === item.id);

      if (exists) {
        return current.map((entry) =>
          entry.id === item.id
            ? {
                ...entry,
                quantity: (Number(entry.quantity) || 1) + 1,
              }
            : entry
        );
      }

      return [...current, { ...item, quantity: 1 }];
    });

    showNotice("Added to your cart.");
  }

  function updateQuantity(id, quantity) {
    if (quantity < 1) {
      setCart((current) =>
        current.filter((item) => item.id !== id)
      );
      return;
    }

    setCart((current) =>
      current.map((item) =>
        item.id === id ? { ...item, quantity } : item
      )
    );
  }

  function removeFromCart(id) {
    setCart((current) =>
      current.filter((item) => item.id !== id)
    );
  }

  const tabs = [
    {
      id: "designs",
      label: "Saved Designs",
      icon: ImageIcon,
      count: designs.length,
    },
    {
      id: "downloads",
      label: "Downloads",
      icon: Download,
      count: downloads.length,
    },
    {
      id: "favourites",
      label: "Favourites",
      icon: Heart,
      count: favourites.length,
    },
    {
      id: "cart",
      label: "Shopping Cart",
      icon: ShoppingCart,
      count: cart.length,
    },
    {
      id: "compare",
      label: "Before & After",
      icon: GitCompareArrows,
    },
    {
      id: "budget",
      label: "Budget & Preferences",
      icon: Wallet,
    },
  ];

  return (
    <DashboardLayout>
    <main className="my-designs-page">
      <div className="my-designs-content">

        <button
          className="my-designs-back"
          onClick={() => navigate("/dashboard")}
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </button>

        <section className="my-designs-heading">
          <span className="my-designs-eyebrow">
            <Palette size={15} />
            YOUR PERSONAL DESIGN COLLECTION
          </span>

          <h1>My Designs</h1>

          <p>
            Your designs, furniture favourites, downloads and room
            budget, all in one place.
          </p>
        </section>

        <div className="my-designs-tabs" role="tablist">
          {tabs.map(({ id, label, icon: Icon, count }) => (
            <button
              key={id}
              className={`my-designs-tab ${
                activeTab === id ? "active" : ""
              }`}
              onClick={() => setActiveTab(id)}
              role="tab"
              aria-selected={activeTab === id}
              type="button"
            >
              <Icon size={17} />
              <span>{label}</span>

              {count !== undefined && (
                <span className="my-designs-tab-count">
                  {count}
                </span>
              )}
            </button>
          ))}
        </div>

        {notice && (
          <div className="my-designs-notice" role="status">
            <Check size={16} />
            <span>{notice}</span>

            <button
              type="button"
              onClick={() => setNotice("")}
              aria-label="Dismiss notification"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* 1. SAVED DESIGNS */}

        {activeTab === "designs" && (
          <>
            <section className="my-designs-toolbar">
              <div>
                <h2>Your Design Collection</h2>
                <p>
                  Revisit, compare and manage your AI-generated rooms.
                </p>
              </div>

              <button
                type="button"
                className="my-designs-primary"
                onClick={() => navigate("/design-studio")}
              >
                <Plus size={17} />
                Create New Design
              </button>
            </section>

            <label className="my-designs-search">
              <Search size={17} />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by room or style..."
                aria-label="Search saved designs"
              />
            </label>

            {filteredDesigns.length === 0 ? (
              <EmptyState
                icon={ImageIcon}
                title={
                  designs.length
                    ? "No matching designs"
                    : "Your collection starts here"
                }
                description={
                  designs.length
                    ? "Try a different room name or style."
                    : "Create your first room design and save it here."
                }
                action={
                  !designs.length
                    ? () => navigate("/design-studio")
                    : undefined
                }
                actionLabel="Create Your First Design"
              />
            ) : (
              <div className="my-designs-grid">
                {filteredDesigns.map((design, index) => (
                  <DesignCard
                    key={design.id ?? index}
                    design={design}
                    onOpen={() => openDesign(design)}
                    onDelete={() => deleteDesign(design.id)}
                    onDownload={() => downloadImage(design)}
                    onCompare={() => {
                      setSelectedDesign(design);
                      setActiveTab("compare");
                    }}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* 2. DOWNLOADS */}

        {activeTab === "downloads" && (
          <section className="my-designs-section">
            <SectionHeading
              title="Downloaded Images"
              description="Images you download through this page are listed here."
            />

            {downloads.length === 0 ? (
              <EmptyState
                icon={Download}
                title="No downloads recorded yet"
                description="Open a saved design and choose Download to record it here."
                action={() => setActiveTab("designs")}
                actionLabel="Browse Saved Designs"
              />
            ) : (
              <div className="my-designs-grid">
                {downloads.map((item, index) => (
                  <article
                    className="my-designs-card"
                    key={item.id ?? index}
                  >
                    <div className="my-designs-card-image">
                      <SafeImage
                        src={getImage(item)}
                        alt={item.name || "Downloaded design"}
                      />
                    </div>

                    <div className="my-designs-card-content">
                      <h3>{item.name || "Room Design"}</h3>

                      <p className="my-designs-date">
                        <Clock3 size={14} />
                        {formatDate(item.createdAt)}
                      </p>

                      <div className="my-designs-card-actions">
                        <button
                          type="button"
                          className="my-designs-open-button"
                          onClick={() => downloadImage(item)}
                        >
                          <Download size={15} />
                          Download Again
                        </button>

                        <button
                          type="button"
                          className="my-designs-icon-button danger"
                          onClick={() =>
                            setDownloads((current) =>
                              current.filter(
                                (entry) => entry.id !== item.id
                              )
                            )
                          }
                          aria-label="Remove download record"
                          title="Remove download record"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 3. FAVOURITES */}

        {activeTab === "favourites" && (
          <section className="my-designs-section">
            <SectionHeading
              title="Favourite Furniture"
              description="Keep the products you love close at hand."
            />

            {favourites.length === 0 ? (
              <EmptyState
                icon={Heart}
                title="No favourite furniture yet"
                description="Products can appear here when you save them as favourites."
                action={() => navigate("/furniture-recommendations")}
                actionLabel="Explore Furniture"
              />
            ) : (
              <div className="my-designs-product-grid">
                {favourites.map((item, index) => (
                  <ProductCard
                    key={item.id ?? index}
                    item={item}
                    onFavourite={() => toggleFavourite(item)}
                    onAdd={() => addToCart(item)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* 4. SHOPPING CART */}

        {activeTab === "cart" && (
          <section className="my-designs-section">
            <SectionHeading
              title="Shopping Cart"
              description="Review your selected furniture and track your planned spending."
            />

            {cart.length === 0 ? (
              <EmptyState
                icon={ShoppingCart}
                title="Your cart is empty"
                description="Add furniture from your recommendations to plan your room."
                action={() => navigate("/furniture-recommendations")}
                actionLabel="Browse Furniture"
              />
            ) : (
              <div className="my-designs-cart-layout">
                <div className="my-designs-cart-list">
                  {cart.map((item, index) => (
                    <article
                      className="my-designs-cart-item"
                      key={item.id ?? index}
                    >
                      {getImage(item) ? (
                        <SafeImage
                          src={getImage(item)}
                          alt={item.name || item.title || "Furniture"}
                          fallbackClassName="my-designs-cart-placeholder"
                        />
                      ) : (
                        <div className="my-designs-cart-placeholder">
                          <ImageIcon size={24} />
                        </div>
                      )}

                      <div className="my-designs-cart-info">
                        <h3>
                          {item.name || item.title || "Furniture item"}
                        </h3>

                        <p>{item.category || item.style || "Furniture"}</p>

                        <strong>
                          ₹{(Number(item.price) || 0).toLocaleString("en-IN")}
                        </strong>
                      </div>

                      <div className="my-designs-quantity">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(
                              item.id,
                              (Number(item.quantity) || 1) - 1
                            )
                          }
                          aria-label="Decrease quantity"
                        >
                          −
                        </button>

                        <span>{item.quantity || 1}</span>

                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(
                              item.id,
                              (Number(item.quantity) || 1) + 1
                            )
                          }
                          aria-label="Increase quantity"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        className="my-designs-icon-button danger"
                        onClick={() => removeFromCart(item.id)}
                        aria-label="Remove from cart"
                      >
                        <Trash2 size={16} />
                      </button>
                    </article>
                  ))}
                </div>

                <aside className="my-designs-summary">
                  <h3>Order Summary</h3>

                  <div>
                    <span>Items</span>
                    <strong>
                      {cart.reduce(
                        (n, item) =>
                          n + (Number(item.quantity) || 1),
                        0
                      )}
                    </strong>
                  </div>

                  <div>
                    <span>Estimated total</span>
                    <strong>
                      ₹{cartTotal.toLocaleString("en-IN")}
                    </strong>
                  </div>

                  <p>
                    Prices are estimates. Checkout is not enabled by
                    this page.
                  </p>
                </aside>
              </div>
            )}
          </section>
        )}

        {/* 5. BEFORE & AFTER */}

        {activeTab === "compare" && (
          <section className="my-designs-section">
            <SectionHeading
              title="Before & After Comparison"
              description="Compare the original room photo with its AI-generated design."
            />

            {designs.length === 0 ? (
              <EmptyState
                icon={GitCompareArrows}
                title="No designs to compare"
                description="Generate and save a design first. Comparison needs both original and generated images."
                action={() => navigate("/design-studio")}
                actionLabel="Create a Design"
              />
            ) : (
              <>
                <label className="my-designs-field">
                  Choose a saved design

                  <select
                    value={selectedDesign?.id ?? ""}
                    onChange={(event) =>
                      setSelectedDesign(
                        designs.find(
                          (item) =>
                            String(item.id) === event.target.value
                        ) || null
                      )
                    }
                  >
                    <option value="">Select a design...</option>

                    {designs.map((item, index) => (
                      <option
                        key={item.id ?? index}
                        value={item.id ?? ""}
                      >
                        {item.roomType ||
                          item.room ||
                          item.style ||
                          `Design ${index + 1}`}
                      </option>
                    ))}
                  </select>
                </label>

                {selectedDesign ? (
                  <div className="my-designs-compare-grid">
                    <ComparePanel
                      title="Original Room"
                      image={
                        selectedDesign.originalImage ||
                        selectedDesign.originalRoomImage ||
                        selectedDesign.roomImage ||
                        selectedDesign.original_image ||
                        selectedDesign.original_room_image ||
                        selectedDesign.uploadedImage ||
                        selectedDesign.uploaded_image
                      }
                    />

                    <ComparePanel
                      title="AI-Generated Design"
                      image={getImage(selectedDesign)}
                    />
                  </div>
                ) : (
                  <div className="my-designs-empty">
                    <div className="my-designs-empty-icon">
                      <GitCompareArrows size={30} />
                    </div>
                    <h2>Select a design</h2>
                    <p>
                      Choose a saved design to view its before-and-after
                      images.
                    </p>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* 6. BUDGET & PREFERENCES */}

        {activeTab === "budget" && (
          <section className="my-designs-section">
            <SectionHeading
              title="Budget & Room Preferences"
              description="Set your room preferences and keep an eye on planned furniture spending."
            />

            <div className="my-designs-budget-grid">
              <article className="my-designs-panel my-designs-budget-panel">
                <span className="my-designs-panel-icon">
                  <Wallet size={21} />
                </span>

                <h3>Room Budget</h3>

                <p className="my-designs-muted">
                  Cart total compared with your budget
                </p>

                <div className="my-designs-budget-amount">
                  ₹{cartTotal.toLocaleString("en-IN")}
                </div>

                <div className="my-designs-budget-track">
                  <span style={{ width: `${budgetPercent}%` }} />
                </div>

                <div className="my-designs-budget-numbers">
                  <span>Spent / planned</span>
                  <strong>₹{budget.toLocaleString("en-IN")}</strong>
                </div>

                <p
                  className={
                    remainingBudget < 0
                      ? "my-designs-over-budget"
                      : "my-designs-remaining"
                  }
                >
                  {remainingBudget < 0
                    ? `₹${Math.abs(remainingBudget).toLocaleString("en-IN")} over budget`
                    : `₹${remainingBudget.toLocaleString("en-IN")} remaining`}
                </p>

                <button
                  type="button"
                  className="my-designs-secondary"
                  onClick={() => setEditingPreferences(true)}
                >
                  <Pencil size={15} />
                  Edit Budget & Preferences
                </button>
              </article>

              <article className="my-designs-panel">
                <span className="my-designs-panel-icon">
                  <Palette size={21} />
                </span>

                <h3>Room Preferences</h3>

                <PreferenceRow
                  label="Room Type"
                  value={preferences.roomType}
                />

                <PreferenceRow
                  label="Design Style"
                  value={preferences.style}
                />

                <PreferenceRow
                  label="Colour Palette"
                  value={preferences.colorPalette}
                />

                <PreferenceRow
                  label="Budget"
                  value={`₹${budget.toLocaleString("en-IN")}`}
                />

                <button
                  type="button"
                  className="my-designs-secondary"
                  onClick={() => setEditingPreferences(true)}
                >
                  <Pencil size={15} />
                  Edit Preferences
                </button>
              </article>
            </div>
          </section>
        )}

        {/* EDIT PREFERENCES MODAL */}

        {editingPreferences && (
          <div
            className="my-designs-modal-backdrop"
            onClick={() => setEditingPreferences(false)}
          >
            <form
              className="my-designs-modal"
              onClick={(event) => event.stopPropagation()}
              onSubmit={(event) => {
                event.preventDefault();
                setEditingPreferences(false);
                showNotice("Room preferences saved.");
              }}
            >
              <button
                type="button"
                className="my-designs-modal-close"
                onClick={() => setEditingPreferences(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>

              <h2>Room Preferences</h2>

              <label className="my-designs-field">
                Room Type

                <select
                  value={preferences.roomType}
                  onChange={(event) =>
                    setPreferences({
                      ...preferences,
                      roomType: event.target.value,
                    })
                  }
                >
                  {[
                    "Living Room",
                    "Bedroom",
                    "Kitchen",
                    "Dining Room",
                    "Bathroom",
                    "Office",
                    "Studio Apartment",
                  ].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>

              <label className="my-designs-field">
                Design Style

                <select
                  value={preferences.style}
                  onChange={(event) =>
                    setPreferences({
                      ...preferences,
                      style: event.target.value,
                    })
                  }
                >
                  {[
                    "Modern",
                    "Minimalist",
                    "Scandinavian",
                    "Bohemian",
                    "Traditional",
                    "Industrial",
                    "Japandi",
                    "Contemporary",
                  ].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>

              <label className="my-designs-field">
                Colour Palette

                <select
                  value={preferences.colorPalette}
                  onChange={(event) =>
                    setPreferences({
                      ...preferences,
                      colorPalette: event.target.value,
                    })
                  }
                >
                  {[
                    "Sage Green",
                    "Warm Neutrals",
                    "Earth Tones",
                    "Coastal Blue",
                    "Monochrome",
                    "Pastel",
                    "Jewel Tones",
                  ].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>

              <label className="my-designs-field">
                Total Room Budget (₹)

                <input
                  type="number"
                  min="0"
                  value={preferences.budget}
                  onChange={(event) =>
                    setPreferences({
                      ...preferences,
                      budget: event.target.value,
                    })
                  }
                />
              </label>

              <button
                type="submit"
                className="my-designs-primary my-designs-save-preferences"
              >
                <Check size={16} />
                Save Preferences
              </button>
            </form>
          </div>
        )}

        {/* PAGE FOOTER */}

        <section className="my-designs-footer">
          <div>
            <h2>Ready for a new look?</h2>
            <p>
              Explore another interior design for your space.
            </p>
          </div>

          <button
            type="button"
            className="my-designs-primary"
            onClick={() => navigate("/design-studio")}
          >
            <Plus size={17} />
            Create New Design
          </button>
        </section>
      </div>
    </main>
     </DashboardLayout>
  );
}

function SectionHeading({ title, description }) {
  return (
    <div className="my-designs-section-heading">
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  actionLabel,
}) {
  return (
    <div className="my-designs-empty">
      <div className="my-designs-empty-icon">
        <Icon size={32} />
      </div>

      <h2>{title}</h2>
      <p>{description}</p>

      {action && (
        <button
          type="button"
          className="my-designs-primary"
          onClick={action}
        >
          <Plus size={17} />
          {actionLabel}
        </button>
      )}
    </div>
  );
}

function DesignCard({
  design,
  onOpen,
  onDelete,
  onDownload,
  onCompare,
}) {
  const image = getImage(design);

  return (
    <article className="my-designs-card">
      <div className="my-designs-card-image">
        <SafeImage
          src={image}
          alt={`${design.style || "Interior"} room design`}
        />

        <span className="my-designs-image-badge">
          AI Generated
        </span>
      </div>

      <div className="my-designs-card-content">
        <h3>
          {design.roomType || design.room || "Room Design"}
        </h3>

        <p className="my-designs-style">
          {design.style || "Modern"} Style
        </p>

        <p className="my-designs-date">
          <Clock3 size={14} />
          {formatDate(design.createdAt)}
        </p>

        {design.colorPalette && (
          <p className="my-designs-card-meta">
            <Palette size={14} />
            {design.colorPalette}
          </p>
        )}

        <div className="my-designs-card-actions">
          <button
            type="button"
            className="my-designs-open-button"
            onClick={onOpen}
          >
            View Design
          </button>

          <button
            type="button"
            className="my-designs-icon-button"
            onClick={onDownload}
            title="Download image"
            aria-label="Download image"
          >
            <Download size={16} />
          </button>

          <button
            type="button"
            className="my-designs-icon-button"
            onClick={onCompare}
            title="Compare before and after"
            aria-label="Compare design"
          >
            <GitCompareArrows size={16} />
          </button>

          <button
            type="button"
            className="my-designs-icon-button danger"
            onClick={onDelete}
            title="Delete design"
            aria-label="Delete design"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}

function ProductCard({ item, onFavourite, onAdd }) {
  const image = getImage(item);

  return (
    <article className="my-designs-product-card">
      <div className="my-designs-product-image">
        <SafeImage
          src={image}
          alt={item.name || item.title || "Furniture"}
        />

        <button
          type="button"
          className="my-designs-favourite-button"
          onClick={onFavourite}
          aria-label="Remove favourite"
        >
          <Heart size={17} fill="currentColor" />
        </button>
      </div>

      <div className="my-designs-product-info">
        <h3>{item.name || item.title || "Furniture item"}</h3>

        <p>{item.category || item.style || "Furniture"}</p>

        <strong>
          ₹{(Number(item.price) || 0).toLocaleString("en-IN")}
        </strong>

        <button
          type="button"
          className="my-designs-open-button"
          onClick={onAdd}
        >
          <Plus size={15} />
          Add to Cart
        </button>

        {item.productUrl && (
          <a
            href={item.productUrl}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink size={14} />
            Product details
          </a>
        )}
      </div>
    </article>
  );
}

function ComparePanel({ title, image }) {
  return (
    <article className="my-designs-compare-panel">
      <h3>{title}</h3>

      <SafeImage
        src={image}
        alt={title}
        fallbackClassName="my-designs-compare-placeholder"
      />
    </article>
  );
}

function PreferenceRow({ label, value }) {
  return (
    <div className="my-designs-preference-row">
      <span>{label}</span>
      <strong>{value || "Not set"}</strong>
    </div>
  );
}

export default MyDesigns;
