import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut, updateProfile } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import { auth } from "../firebase";
import "./Dashboard.css";
import DashboardLayout from "../components/DashboardLayout";


const roomImages = {
  hero: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=2000&q=90",
  studio: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=85",
  saved: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=900&q=85",
  living: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=650&q=85",
  bedroom: "https://res.cloudinary.com/dilvkirbv/image/upload/v1792209857/bed_room_y7et4j.jpg",
  kitchen: "https://res.cloudinary.com/dilvkirbv/image/upload/v1792209988/kitchen-room_oike3i.jpg",
  dining: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=650&q=85",
  livingTwo: "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=650&q=85",
};

const designs = [
  { room: "Living Room", style: "Modern", price: "$8,000", date: "Oct 12, 2025", image: roomImages.living },
  { room: "Bedroom", style: "Minimalist", price: "$6,000", date: "Oct 10, 2025", image: roomImages.bedroom },
  { room: "Kitchen", style: "Modern", price: "$7,500", date: "Oct 8, 2025", image: roomImages.kitchen },
  { room: "Dining Room", style: "Scandinavian", price: "$5,000", date: "Oct 5, 2025", image: roomImages.dining },
  { room: "Living Room", style: "Bohemian", price: "$6,500", date: "Oct 2, 2025", image: roomImages.livingTwo },
];

function Icon({ name, size = 22 }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  const paths = {
    dashboard: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    pencil: <><path d="m14 5 5 5M3 21l4.5-1 12-12a3.5 3.5 0 0 0-5-5l-12 12L3 21Z" /></>,
    folder: <path d="M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Z" />,
    furniture: <><path d="M5 11V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4" /><path d="M4 11h16a2 2 0 0 1 2 2v5H2v-5a2 2 0 0 1 2-2ZM4 18v3m16-3v3" /></>,
    logout: <><path d="M10 17l5-5-5-5m5 5H3" /><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" /></>,
    image: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m4 17 5-5 4 4 3-3 4 4" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />,
    bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z" /><path d="M10 21h4" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
  };

  return <svg {...common}>{paths[name]}</svg>;
}

function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        navigate("/login");
        return;
      }

      try {
        await currentUser.reload();

        if (!currentUser.displayName) {
          await updateProfile(currentUser, { displayName: "Shubha" });
          await currentUser.reload();
        }

        setUser(auth.currentUser);
      } catch (error) {
        console.error("Authentication error:", error);
        setUser(auth.currentUser);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      navigate("/login");
    } catch (error) {
      console.error("Sign out error:", error);
    }
  };

  const go = (path) => navigate(path);

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  if (authLoading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner" />
        <p>Preparing your creative space...</p>
      </div>
    );
  }

  const fullName = user?.displayName?.trim() || user?.email?.split("@")[0] || "Designer";
  const firstName = fullName.split(" ")[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const avatarUrl = "https://api.dicebear.com/9.x/avataaars/svg?seed=Shubha";

  return (
    <div className="dashboard-page">
      <aside className="dashboard-sidebar">
        <button className="sidebar-brand" onClick={() => go("/dashboard")} aria-label="DECOMIND home">
          <span className="brand-mark">
            <svg viewBox="0 0 40 40" aria-hidden="true">
              <path d="M20 3 35 12v16L20 37 5 28V12L20 3Z" />
              <path d="M20 29V12m0 10c-7 0-9-5-9-8 6 0 9 3 9 8Zm0-4c0-5 3-8 8-9 0 5-2 9-8 9Z" />
            </svg>
          </span>
          <span className="brand-copy"><strong>DECOMIND</strong><small>Design Your Dream Space</small></span>
        </button>

        <p className="sidebar-label">YOUR WORKSPACE</p>
        <nav className="sidebar-nav" aria-label="Workspace navigation">
          <button className="sidebar-link active" onClick={() => go("/dashboard")}><Icon name="dashboard" /><span>Dashboard</span></button>
          <button className="sidebar-link" onClick={() => go("/design-studio")}><Icon name="pencil" /><span>Design Studio</span></button>
          <button className="sidebar-link" onClick={() => go("/my-designs")}><Icon name="folder" /><span>My Designs</span></button>
          <button className="sidebar-link" onClick={() => go("/recommendations")}><Icon name="furniture" /><span>Furniture<br />Recommendations</span></button>
          <button className="sidebar-link logout-link" onClick={handleSignOut}><Icon name="logout" /><span>Logout</span></button>
        </nav>


<div className="sidebar-bottom-art" aria-hidden="true">
  <svg
    className="sidebar-leaf-illustration"
    viewBox="0 0 220 300"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <linearGradient id="leafFill" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#a8bb8b" />
        <stop offset="100%" stopColor="#607d58" />
      </linearGradient>
    </defs>

    <g className="botanical-stems">
      <path d="M-12 295 C32 239 56 190 72 139 S99 59 128 15" />
      <path d="M22 248 C62 224 100 207 157 197" />
      <path d="M42 211 C27 174 20 145 24 111" />
      <path d="M64 173 C104 154 132 128 151 94" />
      <path d="M84 128 C68 101 65 76 76 48" />
      <path d="M102 83 C131 67 150 47 159 22" />
      <path d="M10 271 C44 269 75 259 101 240" />
    </g>

    <g className="botanical-leaves">
      <path d="M24 220 C-5 199 -10 166 5 140 C35 158 44 187 24 220Z" />
      <path d="M35 225 C46 190 74 178 104 186 C88 215 63 229 35 225Z" />
      <path d="M42 184 C14 162 9 132 23 108 C48 130 55 157 42 184Z" />
      <path d="M56 185 C62 153 89 135 118 141 C103 169 81 185 56 185Z" />
      <path d="M67 147 C44 124 43 94 61 73 C82 99 84 124 67 147Z" />
      <path d="M80 146 C89 116 116 101 143 109 C125 133 104 147 80 146Z" />
      <path d="M91 109 C75 83 82 55 104 39 C117 66 112 91 91 109Z" />
      <path d="M109 88 C115 61 139 45 164 50 C151 73 132 86 109 88Z" />
      <path d="M111 230 C127 203 156 194 180 207 C160 229 137 237 111 230Z" />
      <path d="M143 198 C151 173 175 159 198 166 C184 187 165 198 143 198Z" />
    </g>

    <g className="botanical-veins">
      <path d="M24 220 L5 140 M24 220 L35 174" />
      <path d="M35 225 L104 186 M35 225 L70 196" />
      <path d="M42 184 L23 108 M42 184 L45 143" />
      <path d="M56 185 L118 141 M56 185 L87 158" />
      <path d="M67 147 L61 73 M67 147 L76 107" />
      <path d="M80 146 L143 109 M80 146 L112 122" />
      <path d="M91 109 L104 39 M91 109 L99 73" />
      <path d="M109 88 L164 50 M109 88 L139 67" />
      <path d="M111 230 L180 207 M111 230 L149 213" />
      <path d="M143 198 L198 166 M143 198 L173 179" />
    </g>
  </svg>

  <p className="sidebar-art-caption">
    “Better Spaces,<br />Brighter Days.”
  </p>
</div>

      </aside>

      <div className="dashboard-workspace">
        <header className="dashboard-navbar">
          <nav className="desktop-nav" aria-label="Website navigation">
            <button className="nav-link active" onClick={() => go("/dashboard")}>Home</button>
            <button className="nav-link" onClick={() => scrollTo("quick-actions")}>Features</button>
            <button className="nav-link" onClick={() => scrollTo("quick-actions")}>How It Works</button>
            <button className="nav-link" onClick={() => scrollTo("recent-designs")}>Gallery</button>
            <button className="nav-link" onClick={() => scrollTo("welcome")}>About</button>
            <button className="nav-link" onClick={() => scrollTo("dashboard-footer")}>Contact</button>
          </nav>

          <div className="navbar-right">
            <div className="notification-wrapper">
              <button className="icon-button" aria-label="Notifications" aria-expanded={notificationOpen} onClick={() => { setNotificationOpen(!notificationOpen); setProfileOpen(false); }}>
                <Icon name="bell" />
                <span className="notification-dot" />
              </button>
              {notificationOpen && (
                <div className="navbar-dropdown notification-dropdown">
                  <h4>Notifications</h4>
                  <p><strong>Welcome to DECOMIND!</strong><br />Start creating your dream interior with AI-powered design tools.</p>
                  <button className="dropdown-close" onClick={() => setNotificationOpen(false)}>Close</button>
                </div>
              )}
            </div>

            <div className="profile-wrapper">
              <button className="profile-trigger" aria-expanded={profileOpen} onClick={() => { setProfileOpen(!profileOpen); setNotificationOpen(false); }}>
                <img src={avatarUrl} className="avatar" alt="" />
                <span>Hi, {firstName}</span>
                <span className={`profile-chevron ${profileOpen ? "rotated" : ""}`}>⌄</span>
              </button>
              {profileOpen && (
                <div className="navbar-dropdown profile-dropdown">
                  <div className="profile-dropdown-header">
                    <img src={avatarUrl} className="avatar" alt="" />
                    <div><strong>{fullName}</strong><small>{user?.email}</small></div>
                  </div>
                  <button onClick={() => { setProfileOpen(false); go("/dashboard"); }}>Dashboard</button>
                  <button onClick={() => { setProfileOpen(false); go("/my-designs"); }}>My Designs</button>
                  <button onClick={() => { setProfileOpen(false); go("/design-studio"); }}>Design Studio</button>
                  <button className="signout-button" onClick={handleSignOut}>Logout</button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="dashboard-main">

<section className="dashboard-intro">
  <div className="dashboard-intro-copy">
    <span className="dashboard-intro-eyebrow">
      YOUR CREATIVE WORKSPACE
    </span>

    <h1>
      {greeting}, {firstName} <span className="intro-sparkle">✦</span>
    </h1>

    <p>Ready to create something beautiful today?</p>
  </div>

  <button
    className="intro-new-design"
    onClick={() => go("/design-studio")}
  >
    + New Design
  </button>
</section>


<section
  className="welcome-hero"
  id="welcome"
  style={{ backgroundImage: `url("https://res.cloudinary.com/dilvkirbv/image/upload/v1792210556/welcome_banner_2_ox2kyh.webp")` }}
>
  <div className="welcome-hero-overlay" />

  <div className="welcome-banner-content">
    <span className="welcome-hero-eyebrow">
      <span className="welcome-eyebrow-dot" />
      AI-POWERED INTERIOR DESIGN
    </span>

    <h1>
      Imagine it.
      <br />
      Design it. <em>Live it.</em>
    </h1>

    <p>
      Transform your space with intelligent design that understands your
      style, your needs, and your vision.
    </p>

    <button
      className="welcome-hero-button"
      onClick={() => go("/design-studio")}
    >
      <span>Start a New Design</span>
      <Icon name="arrow" size={19} />
    </button>
  </div>

  <span className="welcome-hero-caption">
    THOUGHTFULLY DESIGNED LIVING
  </span>
</section>


          <section className="stats-grid" aria-label="Design overview">
            <article className="stat-card"><span className="stat-icon"><Icon name="image" size={25} /></span><div><strong>4</strong><small>Saved Designs</small></div></article>
            <article className="stat-card"><span className="stat-icon"><Icon name="clock" size={25} /></span><div><strong>3</strong><small>Designs in Progress</small></div></article>
            <article className="stat-card"><span className="stat-icon"><Icon name="furniture" size={25} /></span><div><strong>2</strong><small>Furniture Ideas</small></div></article>
            <article className="stat-card"><span className="stat-icon"><Icon name="star" size={25} /></span><div><strong>0</strong><small>Active Projects</small></div></article>
          </section>

          <section className="quick-actions-section" id="quick-actions">
            <div className="section-heading"><h2>Quick Actions</h2><button className="text-button" onClick={() => go("/design-studio")}>View All <Icon name="arrow" size={16} /></button></div>
            <div className="quick-actions-grid">
              <article className="quick-action-card">
                <span className="quick-action-icon"><Icon name="pencil" size={27} /></span>
                <div className="quick-action-copy"><h3>Design Studio</h3><p>Upload a room image and create your dream interior design.</p><button className="pill-button" onClick={() => go("/design-studio")}>Go to Design Studio <Icon name="arrow" size={16} /></button></div>
                <button className="quick-action-image" style={{ backgroundImage: `url("${roomImages.studio}")` }} onClick={() => go("/design-studio")} aria-label="Open Design Studio" />
              </article>
              <article className="quick-action-card">
                <span className="quick-action-icon"><Icon name="image" size={27} /></span>
                <div className="quick-action-copy"><h3>My Designs</h3><p>View and manage your saved designs, and revisit your favourite spaces.</p><button className="pill-button outline" onClick={() => go("/my-designs")}>View My Designs <Icon name="arrow" size={16} /></button></div>
                <button className="quick-action-image" style={{ backgroundImage: `url("${roomImages.saved}")` }} onClick={() => go("/my-designs")} aria-label="View saved designs" />
              </article>
            </div>
          </section>

          <section className="recent-designs-section" id="recent-designs">
            <div className="section-heading"><h2>Recent Designs</h2><button className="text-button" onClick={() => go("/my-designs")}>View All <Icon name="arrow" size={16} /></button></div>
            <div className="recent-designs-grid">
              {designs.map((design, index) => (
                <button className="design-card" key={`${design.room}-${design.style}`} onClick={() => go("/my-designs")}>
                  <img src={design.image} alt={`${design.room} interior`} loading="lazy" />
                  <span className="design-card-info"><strong>{design.room}</strong><small><span>♧</span> {design.style} <i>·</i> {design.price}</small><small><Icon name="calendar" size={13} /> {design.date} <span className="card-more">···</span></small></span>
                </button>
              ))}
            </div>
          </section>

          <section className="bottom-banner">
            <div className="banner-leaf" aria-hidden="true">❧</div>
            <div className="banner-copy"><h2>Ready to transform your space?</h2><p>Start designing today and bring your dream interiors to life with AI.</p></div>
            <button className="pill-button banner-button" onClick={() => go("/design-studio")}>Start Designing <Icon name="arrow" size={17} /></button>
          </section>

          <footer className="dashboard-footer" id="dashboard-footer">
            <span>© {new Date().getFullYear()} DECOMIND</span><span>Designed for the way you live.</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

export default Dashboard;
