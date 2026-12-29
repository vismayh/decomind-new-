
import { useState } from "react";
import {
  createUserWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import { useNavigate } from "react-router-dom";
import {
  House,
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
} from "lucide-react";
import { auth } from "../firebase";
import {
  SiGoogle,
  SiFacebook,
  SiApple,
} from "@icons-pack/react-simple-icons";
import "./RegisterPage.css";

function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!acceptedTerms) {
      setError("Please agree to the Terms of Service and Privacy Policy.");
      return;
    }

    setLoading(true);

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      await updateProfile(userCredential.user, {
        displayName: fullName.trim(),
      });

      setSuccess("Account created successfully! Redirecting to sign in...");

      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      if (err.code === "auth/email-already-in-use") {
        setError("This email is already registered. Redirecting to sign in...");
        setTimeout(() => navigate("/login"), 2000);
      } else if (err.code === "auth/invalid-email") {
        setError("Please enter a valid email address.");
      } else if (err.code === "auth/weak-password") {
        setError("Password should be at least 6 characters.");
      } else {
        setError("Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="register-page">
      <section className="register-card">
        <aside className="register-art-panel">
          <div className="register-brand">
            <div className="register-brand-icon">
              <House size={31} strokeWidth={1.8} />
            </div>
            <div>
              <h2>DECOMIND</h2>
              <p>Design Your Space</p>
            </div>
          </div>

          <div className="register-intro">
            <h1>Join DECOMIND</h1>
            <p>
              Create an account and bring
              <br className="desktop-break" /> your dream space to life.
            </p>
          </div>

          <div className="register-illustration">
            <img
              src="https://res.cloudinary.com/dilvkirbv/image/upload/v1791786118/Calm_Green_Workspace_Retreat_nusmqx.png"
              alt="A person designing a beautiful room using a laptop"
            />
          </div>
        </aside>

        <section className="register-form-panel">
          <form className="register-form" onSubmit={handleRegister}>
            <div className="register-field">
              <label htmlFor="fullName">Full Name</label>
              <div className="register-input-wrap">
                <UserRound size={19} />
                <input
                  id="fullName"
                  type="text"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  autoComplete="name"
                  required
                />
              </div>
            </div>

            <div className="register-field">
              <label htmlFor="registerEmail">Email Address</label>
              <div className="register-input-wrap">
                <Mail size={19} />
                <input
                  id="registerEmail"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="register-field">
              <label htmlFor="registerPassword">Password</label>
              <div className="register-input-wrap">
                <LockKeyhole size={19} />
                <input
                  id="registerPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            <div className="register-field">
              <label htmlFor="confirmPassword">Confirm Password</label>
              <div className="register-input-wrap">
                <LockKeyhole size={19} />
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  aria-label={
                    showConfirmPassword ? "Hide password" : "Show password"
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            <label className="register-terms">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
              />
              <span>
                I agree to the <a href="/terms">Terms of Service</a> and{" "}
                <a href="/privacy">Privacy Policy</a>
              </span>
            </label>

            {error && (
              <p className="register-message register-error" role="alert">
                {error}
              </p>
            )}

            {success && (
              <p className="register-message register-success" role="status">
                {success}
              </p>
            )}

            <button
              type="submit"
              className="register-submit"
              disabled={loading}
            >
              {loading ? "Creating Account..." : "Register"}
            </button>

            <div className="register-divider">
              <span />
              <p>or sign up with</p>
              <span />
            </div>
<div className="register-socials">
  <button
    type="button"
    aria-label="Google sign-up (not configured)"
    title="Google sign-in is not configured"
    onClick={() =>
      setError("Google sign-in is not configured yet.")
    }
  >
    <SiGoogle size={22} color="#4285F4" />
  </button>

  <button
    type="button"
    aria-label="Facebook sign-up (not configured)"
    title="Facebook sign-in is not configured"
    onClick={() =>
      setError("Facebook sign-in is not configured yet.")
    }
  >
    <SiFacebook size={22} color="#1877F2" />
  </button>

  <button
    type="button"
    aria-label="Apple sign-up (not configured)"
    title="Apple sign-in is not configured"
    onClick={() =>
      setError("Apple sign-in is not configured yet.")
    }
  >
    <SiApple size={22} color="#000000" />
  </button>
</div>

            <p className="register-login-prompt">
              Already have an account?{" "}
              <button type="button" onClick={() => navigate("/login")}>
                Log In
              </button>
            </p>
          </form>
        </section>
      </section>
    </main>
  );
}

export default RegisterPage;
