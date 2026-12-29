
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
} from "firebase/auth";
import { auth } from "../firebase";
import "./Loginpage.css";

export default function Loginpage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      navigate("/dashboard", { replace: true });
    } catch (err) {
      console.error("Login error:", err);

      const messages = {
        "auth/invalid-email": "Please enter a valid email address.",
        "auth/user-not-found": "No account found with this email. Please register first.",
        "auth/wrong-password": "Incorrect password. Please try again.",
        "auth/invalid-credential": "Incorrect email or password. Please check and try again.",
        "auth/user-disabled": "This account has been disabled.",
        "auth/too-many-requests": "Too many attempts. Please wait and try again.",
        "auth/network-request-failed": "Network error. Check your internet connection.",
      };

      setError(
        messages[err.code] ||
          "Login failed. Please check your details and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError("");
    setSuccess("");

    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setError("Enter your email address first, then click Forgot password.");
      return;
    }

    setResetLoading(true);

    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      setSuccess(
        "If an account exists for this email, a password reset email has been sent. Check your inbox and spam folder."
      );
    } catch (err) {
      console.error("Password reset error:", err);

      const messages = {
        "auth/invalid-email": "Please enter a valid email address.",
        "auth/user-not-found": "No account was found with this email.",
        "auth/too-many-requests": "Too many requests. Please wait and try again.",
        "auth/network-request-failed": "Network error. Check your internet connection.",
      };

      setError(
        messages[err.code] ||
          "Unable to send the reset email. Please try again."
      );
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <main className="login-page">
      <div className="login-card">
        <section className="welcome-panel">
          <div class="image-container">
          <Link to="/" className="brand">
            <svg viewBox="0 0 48 50" className="brand-icon">
              <path
                d="M4 21.5L24 4L44 21.5V45H4V21.5Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              <path
                d="M16 45V29H32V45"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <path
                d="M24 14V19"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <circle cx="24" cy="24" r="1.6" fill="currentColor" />
            </svg>

            <span className="brand-copy">
              <span className="brand-name">DECOMIND</span>
              <span className="brand-tagline">
                Create Your Dream Space
              </span>
            </span>
          </Link>

          <div className="welcome-copy">
            <h1>Welcome Back</h1>
            <p>
              Good to see you again! Log in
              <br className="desktop-break" /> to continue your journey.
            </p>
          </div>
          </div>
        </section>


        <section className="form-panel">
          <form className="login-form" onSubmit={handleLogin}>
            <div className="field">
              <label htmlFor="email">Email Address</label>
              <div className="input-wrap">
                <svg viewBox="0 0 24 24" className="input-icon">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="M4 7L12 13L20 7" />
                </svg>

                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="Enter your email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                    setSuccess("");
                  }}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <div className="input-wrap">
                <svg viewBox="0 0 24 24" className="input-icon">
                  <rect x="5" y="10" width="14" height="11" rx="2" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                  <path d="M12 14V17" />
                </svg>

                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg viewBox="0 0 24 24">
                      <path d="M3 3L21 21" />
                      <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                      <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7" />
                      <path d="M2 12s3.5 7 10 7c1.2 0 2.3-.2 3.3-.6" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24">
                      <path d="M2 12S5.5 5 12 5s10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div className="forgot-row">
              <button
                type="button"
                className="forgot-link"
                onClick={handleForgotPassword}
                disabled={resetLoading}
              >
                {resetLoading ? "Sending reset email..." : "Forgot password?"}
              </button>
            </div>

            {error && (
              <p className="login-message login-error" role="alert">
                {error}
              </p>
            )}

            {success && (
              <p className="login-message login-success" role="status">
                {success}
              </p>
            )}

            <button
              type="submit"
              className="login-button"
              disabled={loading}
            >
              {loading ? "Logging in..." : "Log In"}
            </button>

            <p className="register-text">
              Don't have an account?{" "}
              <Link to="/register" className="register-link">
                Register
              </Link>
            </p>
          </form>
        </section>
      </div>
    </main>
  );
}
