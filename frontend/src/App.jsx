
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Register from "./pages/RegisterPage";
import Loginpage from "./pages/Loginpage";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import DesignStudio from "./pages/DesignStudio";
import AIDesignResult from "./pages/AIDesignResult";
import FurnitureRecommendations from "./pages/FurnitureRecommendations";
import MyDesigns from "./pages/MyDesigns";

import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* New Home Page opens first */}
        <Route path="/" element={<Home />} />

        {/* Authentication pages */}
        <Route path="/login" element={<Loginpage />} />
        <Route path="/register" element={<Register />} />

        {/* Protected pages */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/design-studio"
          element={
            <ProtectedRoute>
              <DesignStudio />
            </ProtectedRoute>
          }
        />

        <Route
          path="/ai-design-result"
          element={
            <ProtectedRoute>
              <AIDesignResult />
            </ProtectedRoute>
          }
        />

        <Route
          path="/recommendations"
          element={
            <ProtectedRoute>
              <FurnitureRecommendations />
            </ProtectedRoute>
          }
        />

        <Route
          path="/my-designs"
          element={
            <ProtectedRoute>
              <MyDesigns />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
