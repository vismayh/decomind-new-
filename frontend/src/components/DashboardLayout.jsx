
import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Palette,
  Images,
  Armchair,
  LogOut,
  Bell,
  ChevronDown,
  Menu,
  X,
  UserRound,
  Home,
} from "lucide-react";
import { auth } from "../firebase";
import "./DashboardLayout.css";
import "../pages/Dashboard.css";

const sidebarItems = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { label: "Design Studio", path: "/design-studio", icon: Palette },
  { label: "My Designs", path: "/my-designs", icon: Images },
  {
    label: "Furniture Recommendations",
    path: "/recommendations",
    icon: Armchair,
  },
];

export default function DashboardLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [user, setUser] = useState(auth.currentUser);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        setUser(null);
        navigate("/login", { replace: true });
        return;
      }

      setUser(currentUser);
    });

    return unsubscribe;
  }, [navigate]);

  useEffect(() => {
    setSidebarOpen(false);
    setProfileOpen(false);
    setNotificationOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!location.hash) return;

    const sectionId = decodeURIComponent(location.hash.slice(1));
    const timeout = window.setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 100);

    return () => window.clearTimeout(timeout);
  }, [location.pathname, location.hash]);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Unable to sign out:", error);
    }
  };

  const go = (path) => {
    setSidebarOpen(false);
    setProfileOpen(false);
    setNotificationOpen(false);
    navigate(path);
  };

  const displayName =
    user?.displayName?.trim() ||
    user?.email?.split("@")[0] ||
    "User";

  const firstName = displayName.split(/\s+/)[0];
  const fullName = user?.displayName?.trim() || displayName;

  const avatarUrl =
    `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(
      displayName || "Shubha"
    )}`;

  const handleTopNav = (sectionId) => {
    setProfileOpen(false);
    setNotificationOpen(false);

    if (sectionId === "home") {
      go("/dashboard");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (location.pathname === "/dashboard") {
      document.getElementById(sectionId)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    } else {
      navigate(`/dashboard#${sectionId}`);
    }
  };

  return (
    <div className={`dashboard-layout ${sidebarOpen ? "layout-is-open" : ""}`}>
      {sidebarOpen && (
        <button
          type="button"
          className="layout-sidebar-overlay"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`dashboard-sidebar ${sidebarOpen ? "layout-sidebar-open" : ""}`}>
        <button
          type="button"
          className="sidebar-brand"
          onClick={() => go("/dashboard")}
          aria-label="DECOMIND home"
        >
          <span className="brand-mark">
            <svg viewBox="0 0 40 40" aria-hidden="true">
              <path d="M20 3 35 12v16L20 37 5 28V12L20 3Z" />
              <path d="M20 29V12m0 10c-7 0-9-5-9-8 6 0 9 3 9 8Zm0-4c0-5 3-8 8-9 0 5-2 9-8 9Z" />
            </svg>
          </span>
          <span className="brand-copy">
            <strong>DECOMIND</strong>
            <small>Design Your Dream Space</small>
          </span>
        </button>

        <p className="sidebar-label">YOUR WORKSPACE</p>

        <nav className="sidebar-nav" aria-label="Workspace navigation">
          {sidebarItems.map(({ label, path, icon: Icon }) => {
            const active = location.pathname === path;

            return (
              <button
                type="button"
                key={path}
                className={`sidebar-link ${active ? "active" : ""}`}
                onClick={() => go(path)}
              >
                <Icon aria-hidden="true" />
                <span>
                  {label === "Furniture Recommendations" ? (
                    <>Furniture<br />Recommendations</>
                  ) : (
                    label
                  )}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            className="sidebar-link logout-link"
            onClick={handleSignOut}
          >
            <LogOut aria-hidden="true" />
            <span>Logout</span>
          </button>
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
          <button
            type="button"
            className="layout-mobile-menu"
            aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((open) => !open)}
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <nav className="desktop-nav" aria-label="Website navigation">
            <button
              type="button"
              className={`nav-link ${location.pathname === "/dashboard" && !location.hash ? "active" : ""}`}
              onClick={() => handleTopNav("home")}
            >
              Home
            </button>
            <button type="button" className="nav-link" onClick={() => handleTopNav("quick-actions")}>
              Features
            </button>
            <button type="button" className="nav-link" onClick={() => handleTopNav("quick-actions")}>
              How It Works
            </button>
            <button type="button" className="nav-link" onClick={() => handleTopNav("recent-designs")}>
              Gallery
            </button>
            <button type="button" className="nav-link" onClick={() => handleTopNav("welcome")}>
              About
            </button>
            <button type="button" className="nav-link" onClick={() => handleTopNav("dashboard-footer")}>
              Contact
            </button>
          </nav>

          <div className="navbar-right">
            <div className="notification-wrapper">
              <button
                type="button"
                className="icon-button"
                aria-label="Notifications"
                aria-expanded={notificationOpen}
                onClick={() => {
                  setNotificationOpen((open) => !open);
                  setProfileOpen(false);
                }}
              >
                <Bell aria-hidden="true" />
                <span className="notification-dot" />
              </button>

              {notificationOpen && (
                <div className="navbar-dropdown notification-dropdown">
                  <h4>Notifications</h4>
                  <p>
                    <strong>Welcome to DECOMIND!</strong>
                    <br />
                    Start creating your dream interior with AI-powered design tools.
                  </p>
                  <button
                    type="button"
                    className="dropdown-close"
                    onClick={() => setNotificationOpen(false)}
                  >
                    Close
                  </button>
                </div>
              )}
            </div>

            <div className="profile-wrapper">
              <button
                type="button"
                className="profile-trigger"
                aria-expanded={profileOpen}
                onClick={() => {
                  setProfileOpen((open) => !open);
                  setNotificationOpen(false);
                }}
              >
                <img src={avatarUrl} className="avatar" alt="" />
                <span>Hi, {firstName}</span>
                <span className={`profile-chevron ${profileOpen ? "rotated" : ""}`}>
                  ⌄
                </span>
              </button>

              {profileOpen && (
                <div className="navbar-dropdown profile-dropdown">
                  <div className="profile-dropdown-header">
                    <img src={avatarUrl} className="avatar" alt="" />
                    <div>
                      <strong>{fullName}</strong>
                      <small>{user?.email || ""}</small>
                    </div>
                  </div>

                  <button type="button" onClick={() => go("/dashboard")}>
                    Dashboard
                  </button>
                  <button type="button" onClick={() => go("/my-designs")}>
                    My Designs
                  </button>
                  <button type="button" onClick={() => go("/design-studio")}>
                    Design Studio
                  </button>
                  <button
                    type="button"
                    className="signout-button"
                    onClick={handleSignOut}
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="layout-page-content">{children}</main>
      </div>
    </div>
  );
}
