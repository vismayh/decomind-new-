
import React from "react";
import "./Home.css";

const features = [
  {
    icon: "✧",
    title: "AI Room Redesign",
    description: "Transform your space with intelligent design suggestions.",
  },
  {
    icon: "◉",
    title: "Style Selection",
    description: "Explore a wide range of interior styles to match your taste.",
  },
  {
    icon: "▦",
    title: "Wall & Floor Customization",
    description: "Redesign walls, floors and surfaces with ease.",
  },
  {
    icon: "▱",
    title: "Furniture Recommendations",
    description: "Get curated furniture and decor that fit your style and budget.",
  },
  {
    icon: "₹",
    title: "Budget-Based Suggestions",
    description: "Find beautiful designs within your budget range.",
  },
  {
    icon: "▧",
    title: "Image Analysis",
    description: "Smart detection and segmentation for better results.",
  },
];

const styles = [
  {
    name: "Modern",
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=500&q=85",
  },
  {
    name: "Minimalist",
    image:
      "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=500&q=85",
  },
  {
    name: "Luxury",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=500&q=85",
  },
  {
    name: "Scandinavian",
    image:
      "https://images.unsplash.com/photo-1600210491369-e753d80a41f3?auto=format&fit=crop&w=500&q=85",
  },
  {
    name: "Bohemian",
    image:
      "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=500&q=85",
  },
  {
    name: "Traditional",
    image:
      "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=500&q=85",
  },
];

const furniture = [
  {
    name: "Linen Sofa",
    price: "₹ 45,000",
    image:
      "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=500&q=85",
  },
  {
    name: "Accent Chair",
    price: "₹ 18,999",
    image:
      "https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=500&q=85",
  },
  {
    name: "Coffee Table",
    price: "₹ 12,499",
    image:
      "https://images.unsplash.com/photo-1499933374294-4584851497cc?auto=format&fit=crop&w=500&q=85",
  },
  {
    name: "Floor Lamp",
    price: "₹ 8,999",
    image:
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=500&q=85",
  },
  {
    name: "Indoor Plant",
    price: "₹ 2,499",
    image:
      "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=500&q=85",
  },
];

function Home() {
  return (
    <div className="decomind-home">
      <header className="dm-navbar">
        <a className="dm-brand" href="#home">
          <span className="dm-logo">❖</span>
          <span>DECOMIND</span>
        </a>

        <nav className="dm-nav-links">
          <a className="active" href="#home">Home</a>
          <a href="#features">Features</a>
          <a href="#how-it-works">How It Works</a>
          <a href="#styles">Gallery</a>
          <a href="#about">About</a>
        </nav>

        <div className="dm-nav-actions">
          <a className="dm-login" href="/login">Login</a>
          <a className="dm-button dm-button-small" href="/register">
            Get Started
          </a>
        </div>
      </header>

      <main>
        <section className="dm-hero" id="home">
          <div className="dm-hero-content">
            <span className="dm-eyebrow">AI POWERED INTERIOR DESIGN</span>
            <h1>Redesign Your Space with AI</h1>
            <p className="dm-hero-description">
              Upload a photo of your room, choose your style and budget,
              and let our AI create a beautiful, functional space tailored
              to your needs.
            </p>

            <div className="dm-hero-benefits">
              <span><b>♧</b> Save Time<br />with AI</span>
              <span><b>♧</b> Personalized<br />Designs</span>
              <span><b>✧</b> Better Spaces<br />for Your Life</span>
            </div>

            <div className="dm-hero-buttons">
              <a href="/design-studio" className="dm-button">
                Design My Room <span>→</span>
              </a>
              <a href="#how-it-works" className="dm-button dm-button-outline">
                Explore How It Works
              </a>
            </div>
          </div>

          <div className="dm-hero-image">
            <img
              src="https://res.cloudinary.com/dilvkirbv/image/upload/v1792137285/hero_image_cmm8ou.jpg"
              alt="Beautiful AI-inspired living room interior"
            />
          </div>
        </section>

        <section className="dm-how" id="how-it-works">
          <span className="dm-eyebrow">HOW IT WORKS</span>
          <h2>Your Room. Your Style. AI-Powered.</h2>

          <div className="dm-steps">
            <article className="dm-step">
              <div className="dm-step-icon">
                <span className="dm-step-number">01</span>
                <span>♧</span>
              </div>
              <h3>Upload a Photo</h3>
              <p>Share a clear photo of your room<br />or space you want to redesign.</p>
            </article>

            <article className="dm-step">
              <div className="dm-step-icon">
                <span className="dm-step-number">02</span>
                <span>☷</span>
              </div>
              <h3>Customize Your Style</h3>
              <p>Choose your room type, design style,<br />colour palette and budget.</p>
            </article>

            <article className="dm-step">
              <div className="dm-step-icon">
                <span className="dm-step-number">03</span>
                <span>✧</span>
              </div>
              <h3>Generate Your Design</h3>
              <p>Our AI creates a stunning redesign<br />tailored to your preferences.</p>
            </article>
          </div>
        </section>

        <section className="dm-before-after" aria-label="Room transformation">
          <div className="dm-room-image">
            <img
              src="https://res.cloudinary.com/dilvkirbv/image/upload/v1787546654/ChatGPT_Image_Aug_24_2026_10_00_04_AM_x8ygkh.png"
              alt="Room before redesign"
            />
            <span className="dm-image-label">BEFORE</span>
          </div>
          <span className="dm-transform-arrow">→</span>
          <div className="dm-room-image">
            <img
              src="https://res.cloudinary.com/dilvkirbv/image/upload/v1787546718/after_image_bipkpo.jpg"
              alt="Room after redesign"
            />
            <span className="dm-image-label">AFTER</span>
          </div>
        </section>

        <section className="dm-section dm-features" id="features">
          <span className="dm-eyebrow">KEY FEATURES</span>
          <h2>Powerful Features for Your Dream Space</h2>

          <div className="dm-feature-grid">
            {features.map((feature) => (
              <article className="dm-feature-card" key={feature.title}>
                <span className="dm-feature-icon">{feature.icon}</span>
                <div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="dm-section dm-styles" id="styles">
          <span className="dm-eyebrow">EXPLORE INTERIOR STYLES</span>
          <h2>Find Your Perfect Style</h2>

          <div className="dm-style-grid">
            {styles.map((style) => (
              <article className="dm-style-card" key={style.name}>
                <img src={style.image} alt={`${style.name} interior style`} />
                <h3>{style.name}</h3>
              </article>
            ))}
          </div>
        </section>

        <section className="dm-section dm-furniture">
          <span className="dm-eyebrow">FEATURED FURNITURE RECOMMENDATIONS</span>
          <h2>Stylish Pieces for Your Space</h2>

          <div className="dm-furniture-grid">
            {furniture.map((item) => (
              <article className="dm-product-card" key={item.name}>
                <div className="dm-product-image">
                  <img src={item.image} alt={item.name} />
                </div>
                <div className="dm-product-info">
                  <h3>{item.name}</h3>
                  <p>{item.price}</p>
                  <button
                    type="button"
                    className="dm-details-button"
                    onClick={() =>
                      window.alert(`${item.name} — ${item.price}`)
                    }
                  >
                    View Details →
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="dm-why" id="about">
          <div className="dm-why-heading">
            <span className="dm-eyebrow">WHY CHOOSE DECOMIND</span>
            <h2>Smarter Design. Better Living.</h2>
          </div>

          <div className="dm-why-benefits">
            <article><span>♙</span><h3>Personalized</h3><p>Designs that match<br />your unique style.</p></article>
            <article><span>⚙</span><h3>AI-Powered</h3><p>Smart technology for<br />better results.</p></article>
            <article><span>₹</span><h3>Budget Friendly</h3><p>Beautiful spaces<br />within your budget.</p></article>
            <article><span>ϟ</span><h3>Fast & Easy</h3><p>Get your dream space<br />in just a few clicks.</p></article>
          </div>
        </section>

        <section className="dm-cta">
          <div>
            <span className="dm-cta-eyebrow">READY TO REDESIGN YOUR SPACE?</span>
            <h2>Let's Create Something Beautiful Together.</h2>
            <p>Start your interior design journey with DECOMIND today.</p>
            <a href="/register" className="dm-cta-button">Get Started →</a>
          </div>
          <div className="dm-cta-decoration" aria-hidden="true">⌂　♧　⌂</div>
        </section>
      </main>

      <footer className="dm-footer">
        <div className="dm-footer-main">
          <div className="dm-footer-brand">
            <a className="dm-brand" href="#home">
              <span className="dm-logo">❖</span>
              <span>DECOMIND</span>
            </a>
            <p>Smarter spaces. Better living.</p>
          </div>

          <div className="dm-footer-column">
            <h3>Quick Links</h3>
            <a href="#home">Home</a>
            <a href="#features">Features</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#styles">Gallery</a>
            <a href="#about">About</a>
          </div>

          <div className="dm-footer-column">
            <h3>Product</h3>
            <a href="/design-studio">Design Studio</a>
            <a href="/design-studio">My Designs</a>
            <a href="#furniture">Furniture Recommendations</a>
            <a href="/design-studio">AI Design Result</a>
          </div>

          <div className="dm-footer-column">
            <h3>Resources</h3>
            <a href="#about">Help Center</a>
            <a href="#about">FAQs</a>
            <a href="#about">Privacy Policy</a>
            <a href="#about">Terms & Conditions</a>
          </div>

          <div className="dm-footer-column">
            <h3>Contact Us</h3>
            <a href="mailto:support@decomind.com">✉ support@decomind.com</a>
            <span>⌖ India</span>
            <a href="tel:+919876543210">☎ +91 98765 43210</a>
          </div>
        </div>

        <div className="dm-footer-bottom">
          <span>© 2025 DECOMIND. All rights reserved.</span>
          <div className="dm-socials">
            <a href="#about" aria-label="Instagram">◎</a>
            <a href="#about" aria-label="Facebook">f</a>
            <a href="#about" aria-label="X">𝕏</a>
            <a href="#about" aria-label="LinkedIn">in</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Home;
