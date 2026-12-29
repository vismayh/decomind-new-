function Navbar() {
  return (
    <nav className="navbar">
      <div className="logo-section">
        <div className="logo-icon">
          <img src="https://res.cloudinary.com/dilvkirbv/image/upload/e_background_removal/c_auto,h_70,w_200/q_auto:best/final_logo_jt8ytf.jpg" className="logo-icon"/>
        </div>
      </div>

      <div className="nav-links">
        <a href="#home" className="active">Home</a>
        <a href="#about">About</a>
        <a href="#features">Features</a>
        <a href="#how-it-works">How It Works</a>
        <a href="#gallery">Gallery</a>
        <a href="#contact">Contact</a>
      </div>

      <div className="auth-buttons">
        <button className="login-btn">Log In</button>
        <button className="register-btn">Register</button>
      </div>
    </nav>
  );
}

export default Navbar;