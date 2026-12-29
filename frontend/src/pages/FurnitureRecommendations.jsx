
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Search,
  Sofa,
  RefreshCw,
  ExternalLink,
  Heart,
  Eye,
  SlidersHorizontal,
  ShoppingCart,
} from "lucide-react";
import { getFurnitureRecommendations } from "../api";
import DashboardLayout from "../components/DashboardLayout";
import "./FurnitureRecommendations.css";

function readDesignBrief() {
  try {
    const saved = sessionStorage.getItem("decomindDesignBrief");
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
}

function buildRetailerSearchQuery(productName = "", includeBrand = true) {
  const parts = [];

  const clean = (value) => {
    if (!value || value === "All") return "";
    return String(value).trim();
  };

  // Actual product/search term first.
  if (clean(productName)) {
    parts.push(clean(productName));
  }

  // Use the selected brand when requested.
  if (includeBrand && clean(brand)) {
    parts.push(clean(brand));
  }

  // Include the user's design preferences.
  if (clean(style)) {
    parts.push(clean(style));
  }

  if (clean(room)) {
    parts.push(`for ${clean(room)}`);
  }

  if (clean(palette)) {
    parts.push(`${clean(palette)} colour`);
  }

  // Convert the selected budget range to a useful search phrase.
  const budgetLabels = {
    "0-10000": "under Rs 10000",
    "10000-50000": "Rs 10000 to Rs 50000",
    "50000-100000": "Rs 50000 to Rs 100000",
    "100000-250000": "Rs 100000 to Rs 250000",
    "250000+": "above Rs 250000",
  };

  const budgetText = budgetLabels[clean(budget)];

  if (budgetText) {
    parts.push(budgetText);
  }

  return parts.join(" ").replace(/\s+/g, " ").trim();
}

function buildRetailerUrl(retailer, query) {
  const encodedQuery = encodeURIComponent(query);

  if (retailer === "amazon") {
    return `https://www.amazon.in/s?k=${encodedQuery}`;
  }

  return `https://www.flipkart.com/search?q=${encodedQuery}`;
}


function formatPrice(price) {
  const amount = Number(price);

  if (!Number.isFinite(amount) || amount <= 0) {
    return "Price unavailable";
  }

  return `₹ ${amount.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

function FurnitureRecommendations() {
  const navigate = useNavigate();

  const [brief] = useState(readDesignBrief);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [style, setStyle] = useState(brief.style || "Modern");
  const [room, setRoom] = useState(
    brief.roomType || brief.room || "Living Room"
  );
  const [budget, setBudget] = useState(
    brief.budget !== undefined && brief.budget !== ""
      ? String(brief.budget)
      : "50000-100000"
  );
  const [palette, setPalette] = useState(
    brief.colorPalette || brief.color_palette || "All"
  );

  // Keep the original search and brand filtering functionality.
  const [searchInput, setSearchInput] = useState("");
  const [brandInput, setBrandInput] = useState("");
  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("");

 const FAVOURITES_KEY = "decomindFavouriteFurniture";

const [favorites, setFavorites] = useState(() => {
  try {
    const saved = JSON.parse(
      localStorage.getItem(FAVOURITES_KEY) || "[]"
    );

    return Array.isArray(saved)
      ? saved
          .filter((item) => item && item.id != null)
          .map((item) => item.id)
      : [];
  } catch {
    return [];
  }
});

  async function loadProducts(
    nextStyle = style,
    nextRoom = room,
    nextBudget = budget,
    nextSearch = search,
    nextBrand = brand,
    nextPalette = palette
  ) {
    setLoading(true);
    setError("");

    try {
      const response = await getFurnitureRecommendations(
        nextStyle,
        nextRoom,
        nextBudget === "All" ? "" : nextBudget,
        nextSearch,
        nextBrand,
        nextPalette === "All" ? "" : nextPalette
      );

      if (response.status !== "success") {
        throw new Error(
          response.message || "Unable to load furniture recommendations."
        );
      }

      setProducts(
        Array.isArray(response.recommendations)
          ? response.recommendations
          : []
      );
    } catch (err) {
      setProducts([]);
      setError(
        err.message ||
          "Could not connect to the recommendation service. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts(
      style,
      room,
      budget,
      "",
      "",
      palette
    );
    // Initial fetch only; filter changes are handled by their controls.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyFilters(event) {
    event.preventDefault();
    setSearch(searchInput.trim());
    setBrand(brandInput.trim());

    loadProducts(
      style,
      room,
      budget,
      searchInput.trim(),
      brandInput.trim(),
      palette
    );
  }

  function handleFilterChange(setter, value, key) {
    setter(value);

    const next = {
      style,
      room,
      budget,
      palette,
    };

    next[key] = value;

    loadProducts(
      next.style,
      next.room,
      next.budget,
      search,
      brand,
      next.palette
    );
  }

  function clearFilters() {
    const defaultStyle = "Modern";
    const defaultRoom = "Living Room";
    const defaultBudget = "All";
    const defaultPalette = "All";

    setStyle(defaultStyle);
    setRoom(defaultRoom);
    setBudget(defaultBudget);
    setPalette(defaultPalette);
    setSearchInput("");
    setBrandInput("");
    setSearch("");
    setBrand("");

    loadProducts(
      defaultStyle,
      defaultRoom,
      defaultBudget,
      "",
      "",
      defaultPalette
    );
  }

  function toggleFavorite(product, productId) {
  try {
    const saved = JSON.parse(
      localStorage.getItem(FAVOURITES_KEY) || "[]"
    );

    const current = Array.isArray(saved)
      ? saved.filter((item) => item && item.id != null)
      : [];

    const alreadySaved = current.some(
      (item) => String(item.id) === String(productId)
    );

    const updated = alreadySaved
      ? current.filter(
          (item) => String(item.id) !== String(productId)
        )
      : [
          ...current,
          {
            id: productId,
            name: product.title || "Furniture product",
            title: product.title || "Furniture product",
            image: product.primary_image || "",
            image_url: product.primary_image || "",
            price: Number(product.price_inr) || 0,
            category:
              product.categories || room || "Furniture",
            categories:
              product.categories || room || "Furniture",
            style: style,
            productUrl: product.url || "",
            url: product.url || "",
          },
        ];

    localStorage.setItem(
      FAVOURITES_KEY,
      JSON.stringify(updated)
    );

    setFavorites(updated.map((item) => item.id));
  } catch (error) {
    console.error("Unable to update furniture favourites:", error);
    window.alert(
      "Unable to save this favourite. Please check browser storage."
    );
  }
}
function addRecommendationToCart(product, productId) {
  try {
    const saved = JSON.parse(
      localStorage.getItem("decomindCart") || "[]"
    );

    const current = Array.isArray(saved) ? saved : [];

    const existing = current.find(
      (item) => String(item.id) === String(productId)
    );

    let updated;

    if (existing) {
      updated = current.map((item) =>
        String(item.id) === String(productId)
          ? {
              ...item,
              quantity: (Number(item.quantity) || 1) + 1,
            }
          : item
      );
    } else {
      updated = [
        ...current,
        {
          id: productId,
          name: product.title || "Furniture product",
          title: product.title || "Furniture product",
          image: product.primary_image || "",
          image_url: product.primary_image || "",
          price: Number(product.price_inr) || 0,
          category: product.categories || room || "Furniture",
          style: style,
          productUrl: product.url || "",
          url: product.url || "",
          quantity: 1,
        },
      ];
    }

    localStorage.setItem("decomindCart", JSON.stringify(updated));

    window.alert(
      existing
        ? "Quantity updated in your cart."
        : "Furniture added to your cart."
    );
  } catch (error) {
    console.error("Unable to update furniture cart:", error);
    window.alert(
      "Unable to save this item. Please check browser storage."
    );
  }
}
function buildRetailerSearchQuery(productName = "") {
  const parts = [];
  const add = (value) => {
    if (value && String(value).trim() && String(value).trim() !== "All") {
      parts.push(String(value).trim());
    }
  };

  add(productName);
  add(brand);
  add(style);

  if (room && room !== "All") {
    parts.push(`for ${room}`);
  }

  if (palette && palette !== "All") {
    parts.push(`${palette} colour`);
  }

  const budgetLabels = {
    "0-10000": "under Rs 10000",
    "10000-50000": "Rs 10000 to Rs 50000",
    "50000-100000": "Rs 50000 to Rs 100000",
    "100000-250000": "Rs 100000 to Rs 250000",
    "250000+": "above Rs 250000",
  };

  add(budgetLabels[budget]);

  return parts.join(" ").replace(/\s+/g, " ").trim() || "furniture";
}


  return (
    <DashboardLayout>
      <div className="recommendations-page">
        <main className="recommendations-main">
          <button
            className="recommendations-back"
            onClick={() => navigate("/ai-design-result")}
            type="button"
          >
            <ArrowLeft size={16} />
            Back to AI Design Result
          </button>

          <section className="recommendations-heading">
            <h1>Furniture Recommendations</h1>
            <p>Discover furniture that matches your style and budget</p>
          </section>

          <section className="recommendations-filter-panel">
            <form
              className="recommendations-filter-form"
              onSubmit={applyFilters}
            >
              <label className="recommendations-filter-field">
                <span>Style</span>
                <select
                  value={style}
                  onChange={(event) =>
                    handleFilterChange(
                      setStyle,
                      event.target.value,
                      "style"
                    )
                  }
                >
                  <option value="Modern">Modern</option>
                  <option value="Contemporary">Contemporary</option>
                  <option value="Minimalist">Minimalist</option>
                  <option value="Scandinavian">Scandinavian</option>
                  <option value="Traditional">Traditional</option>
                  <option value="Industrial">Industrial</option>
                  <option value="Bohemian">Bohemian</option>
                  <option value="Japandi">Japandi</option>
                </select>
              </label>

              <label className="recommendations-filter-field">
                <span>Room Type</span>
                <select
                  value={room}
                  onChange={(event) =>
                    handleFilterChange(
                      setRoom,
                      event.target.value,
                      "room"
                    )
                  }
                >
                  <option value="Living Room">Living Room</option>
                  <option value="Bedroom">Bedroom</option>
                  <option value="Dining Room">Dining Room</option>
                  <option value="Home Office">Home Office</option>
                  <option value="Kitchen">Kitchen</option>
                  <option value="Bathroom">Bathroom</option>
                  <option value="Balcony">Balcony</option>
                </select>
              </label>

              <label className="recommendations-filter-field">
                <span>Budget</span>
                <select
                  value={budget}
                  onChange={(event) =>
                    handleFilterChange(
                      setBudget,
                      event.target.value,
                      "budget"
                    )
                  }
                >
                  <option value="All">All budgets</option>
                  <option value="0-10000">Under ₹ 10,000</option>
                  <option value="10000-50000">₹ 10,000 – ₹ 50,000</option>
                  <option value="50000-100000">₹ 50,000 – ₹ 1,00,000</option>
                  <option value="100000-250000">₹ 1,00,000 – ₹ 2,50,000</option>
                  <option value="250000+">Above ₹ 2,50,000</option>
                </select>
              </label>

              <label className="recommendations-filter-field">
                <span>Color</span>
                <select
                  value={palette}
                  onChange={(event) =>
                    handleFilterChange(
                      setPalette,
                      event.target.value,
                      "palette"
                    )
                  }
                >
                  <option value="All">All</option>
                  <option value="Neutral">Neutral</option>
                  <option value="White">White</option>
                  <option value="Beige">Beige</option>
                  <option value="Brown">Brown</option>
                  <option value="Green">Green</option>
                  <option value="Black">Black</option>
                  <option value="Grey">Grey</option>
                  <option value="Blue">Blue</option>
                </select>
              </label>

              <div className="recommendations-extra-filters">
                <label className="recommendations-filter-field recommendations-search-field">
                  <span>Search furniture</span>
                  <div className="recommendations-input-wrap">
                    <Search size={16} />
                    <input
                      type="search"
                      value={searchInput}
                      onChange={(event) =>
                        setSearchInput(event.target.value)
                      }
                      placeholder="Sofa, chair, table..."
                    />
                  </div>
                </label>

                <label className="recommendations-filter-field recommendations-brand-field">
                  <span>Brand</span>
                  <input
                    type="text"
                    value={brandInput}
                    onChange={(event) =>
                      setBrandInput(event.target.value)
                    }
                    placeholder="Enter brand"
                  />
                </label>

                <button
                  className="recommendations-search-button"
                  type="submit"
                  disabled={loading}
                >
                  <Search size={16} />
                  Search
                </button>

                <button
                  className="recommendations-clear-button"
                  type="button"
                  onClick={clearFilters}
                  disabled={loading}
                >
                  Clear
                </button>
              </div>
            </form>
          </section>

          <section className="recommendations-results">
            <div className="recommendations-results-heading">
              <div>
                <h2>Recommended for you</h2>
                <p>
                  {loading
                    ? "Finding suitable furniture..."
                    : `${products.length} ${
                        products.length === 1 ? "product" : "products"
                      } found`}
                  {search ? ` for "${search}"` : ""}
                  {brand ? ` from "${brand}"` : ""}
                </p>
              </div>

              <span className="recommendations-engine-label">
                <SlidersHorizontal size={15} />
                Smart matching
              </span>
            </div>

            {!loading && (search.trim() || brand.trim()) && (
              <div className="recommendations-retailer-links">
                <a
                  href={`https://www.amazon.in/s?k=${encodeURIComponent(
                   buildRetailerSearchQuery(search)
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="recommendations-retailer-link"
                >
                  Search Amazon
                  <ExternalLink size={13} />
                </a>

                <a
                  href={`https://www.flipkart.com/search?q=${encodeURIComponent(
                    buildRetailerSearchQuery(search)
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="recommendations-retailer-link"
                >
                  Search Flipkart
                  <ExternalLink size={13} />
                </a>
              </div>
            )}



            {loading && (
              <div className="recommendations-state">
                <RefreshCw
                  className="recommendations-spinner"
                  size={29}
                />
                <h3>Finding your furniture</h3>
                <p>Matching products with your selected preferences.</p>
              </div>
            )}

            {!loading && error && (
              <div className="recommendations-state recommendations-error">
                <h3>We couldn't load recommendations</h3>
                <p>{error}</p>
                <button
                  className="recommendations-search-button"
                  onClick={() =>
                    loadProducts(
                      style,
                      room,
                      budget,
                      search,
                      brand,
                      palette
                    )
                  }
                  type="button"
                >
                  <RefreshCw size={16} />
                  Try again
                </button>
              </div>
            )}


{!loading && !error && products.length === 0 && (
  <div className="recommendations-state">
    <ShoppingBagIcon />

    <h3>No matching products found</h3>

    <p>
      We couldn't find a relevant match in our furniture dataset.
      Search external retailers for more options.
    </p>

    {search.trim() && (
      <p>
        Search query: <strong>{search.trim()}</strong>
      </p>
    )}

    <div className="recommendations-retailer-links">
      <a
        href={`https://www.amazon.in/s?k=${encodeURIComponent(
          [search, brand].filter(Boolean).join(" ") || "furniture"
        )}`}
        target="_blank"
        rel="noopener noreferrer"
        className="recommendations-retailer-link"
      >
        Search Amazon
        <ExternalLink size={13} />
      </a>

      <a
        href={`https://www.flipkart.com/search?q=${encodeURIComponent(
          [search, brand].filter(Boolean).join(" ") || "furniture"
        )}`}
        target="_blank"
        rel="noopener noreferrer"
        className="recommendations-retailer-link"
      >
        Search Flipkart
        <ExternalLink size={13} />
      </a>
    </div>

    <button
      className="recommendations-search-button"
      onClick={clearFilters}
      type="button"
    >
      Clear filters
    </button>
  </div>
)}

            {!loading && !error && products.length > 0 && (
              <div className="recommendations-product-grid">
                {products.map((product, index) => {
                  const productName =
                    product.title || "Furniture product";
                  const productId = product.id ?? index;

                  const image =
                    typeof product.primary_image === "string"
                      ? product.primary_image.trim()
                      : "";

                  const productUrl =
                    typeof product.url === "string"
                      ? product.url.trim()
                      : "";

                  const validUrl =
                    productUrl.startsWith("https://") ||
                    productUrl.startsWith("http://");

                  const favorite = favorites.includes(productId);

                  return (
                    <article
                      className="recommendations-product-card"
                      key={productId}
                    >
                      <div className="recommendations-product-image">
                        {image ? (
                          <img
                            src={image}
                            alt={productName}
                            loading="lazy"
                            onError={(event) => {
                              event.currentTarget.style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="recommendations-image-placeholder">
                            <Sofa size={40} />
                            <span>Image unavailable</span>
                          </div>
                        )}

                        <button
                          className={`recommendations-favorite ${
                            favorite ? "is-favorite" : ""
                          }`}
                          type="button"
                          onClick={() => toggleFavorite(product, productId)}
                          aria-label={
                            favorite
                              ? `Remove ${productName} from favourites`
                              : `Add ${productName} to favourites`
                          }
                          aria-pressed={favorite}
                        >
                          <Heart
                            size={17}
                            fill={favorite ? "currentColor" : "none"}
                          />
                        </button>
                      </div>

                      <div className="recommendations-product-info">
                        <h3 title={productName}>{productName}</h3>

                        <p className="recommendations-product-category">
                          {product.categories || room || "Furniture"}
                        </p>

                        <strong className="recommendations-product-price">
                          {formatPrice(product.price_inr)}
                        </strong>

                        <button
  type="button"
  className="recommendations-add-to-cart"
  onClick={() => addRecommendationToCart(product, productId)}
>
  <ShoppingCart size={16} />
  Add to Cart
</button>

                        {Number.isFinite(
                          Number(product.recommendation_score)
                        ) &&
                          product.recommendation_score !== "" && (
                            <p className="recommendations-product-score">
                              <span aria-hidden="true">★</span>
                              {" "}
                              Match score:{" "}
                              {Number(product.recommendation_score)}
                            </p>
                          )}

                        {product.description && (
                          <p className="recommendations-product-description">
                            {String(product.description)}
                          </p>
                        )}


                        {validUrl ? (
                          <a
                            className="recommendations-product-link"
                            href={productUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Eye size={16} />
                            View Details
                            <ExternalLink size={14} />
                          </a>
                        ) : (
                          <p className="recommendations-product-description">
                            Browse retailer websites to compare similar products.
                          </p>
                        )}

                        <div className="recommendations-retailer-links">
                          <a
                            href={`https://www.amazon.in/s?k=${encodeURIComponent(
                              buildRetailerSearchQuery(productName)
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="recommendations-retailer-link"
                          >
                            Amazon
                            <ExternalLink size={13} />
                          </a>

                          <a
                            href={`https://www.flipkart.com/search?q=${encodeURIComponent(
                              buildRetailerSearchQuery(productName)
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="recommendations-retailer-link"
                          >
                            Flipkart
                            <ExternalLink size={13} />
                          </a>
                        </div>

                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="recommendations-footer">
            <div>
              <h2>Want to try another look?</h2>
              <p>Return to Design Studio to create a different room design.</p>
            </div>

            <button
              className="recommendations-search-button"
              onClick={() => navigate("/design-studio")}
              type="button"
            >
              Create another design
              <ArrowRight size={16} />
            </button>
          </section>
        </main>
      </div>
    </DashboardLayout>
  );
}

function ShoppingBagIcon() {
  return <Sofa size={34} />;
}

export default FurnitureRecommendations;
