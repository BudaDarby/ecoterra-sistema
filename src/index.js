import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { useState, useEffect } from "react";
import { LayoutDashboard, Package, ShoppingCart, BoxIcon } from "lucide-react";
import VistaSAC from "./VistaSAC";
import ControlInventario from "./ControlInventario";
import SistemaPedidosSAC from "./SistemaPedidosSAC";
import Dashboard from "./Dashboard";
import "./styles.css";

// ============================================
// NAVIGATION BAR - HYBRID (Top Desktop / Bottom Mobile)
// ============================================
function NavigationBar({ activeView, onNavigate, isMobile }) {
  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "sac", label: "Vista SAC", icon: BoxIcon },
    { id: "pedidos", label: "Pedidos", icon: ShoppingCart },
    { id: "admin", label: "Inventario", icon: Package },
  ];

  if (isMobile) {
    // MOBILE: Bottom Navigation
    return (
      <nav
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          background: "white",
          boxShadow: "0 -4px 20px rgba(0,0,0,0.1)",
          zIndex: 1000,
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          padding: "8px 0",
          paddingBottom: "max(8px, env(safe-area-inset-bottom))",
        }}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "4px",
                padding: "8px 4px",
                border: "none",
                background: "none",
                cursor: "pointer",
                color: isActive ? "#667eea" : "#9ca3af",
                transition: "all 0.2s",
              }}
            >
              <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: isActive ? "700" : "600",
                }}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    );
  }

  // DESKTOP: Top Navigation
  return (
    <nav
      style={{
        position: "sticky",
        top: 0,
        background: "white",
        boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
        zIndex: 1000,
      }}
    >
      <div
        style={{
          maxWidth: "1400px",
          margin: "0 auto",
          padding: "0 32px",
          display: "flex",
          alignItems: "center",
          gap: "8px",
        }}
      >
        {/* Logo/Brand */}
        <div
          style={{
            fontSize: "24px",
            fontWeight: "900",
            color: "#667eea",
            padding: "16px 0",
            marginRight: "24px",
          }}
        >
          📦 SAC
        </div>

        {/* Nav Tabs */}
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "20px 20px",
                border: "none",
                background: "none",
                cursor: "pointer",
                color: isActive ? "#667eea" : "#6b7280",
                fontWeight: isActive ? "700" : "600",
                fontSize: "15px",
                borderBottom: isActive
                  ? "3px solid #667eea"
                  : "3px solid transparent",
                transition: "all 0.2s",
                position: "relative",
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.color = "#374151";
                  e.currentTarget.style.borderBottomColor = "#e5e7eb";
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.color = "#6b7280";
                  e.currentTarget.style.borderBottomColor = "transparent";
                }
              }}
            >
              <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
              {item.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

// ============================================
// MAIN APP COMPONENT
// ============================================
function App() {
  const [vista, setVista] = useState("dashboard");
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // Detect mobile
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  return (
    <div style={{ minHeight: "100vh" }}>
      {/* Navigation */}
      <NavigationBar
        activeView={vista}
        onNavigate={setVista}
        isMobile={isMobile}
      />

      {/* Content */}
      <div
        style={{
          paddingBottom: isMobile ? "80px" : "0",
        }}
      >
        {vista === "dashboard" && <Dashboard />}
        {vista === "sac" && <VistaSAC />}
        {vista === "pedidos" && <SistemaPedidosSAC />}
        {vista === "admin" && <ControlInventario />}
      </div>
    </div>
  );
}

// ============================================
// RENDER
// ============================================
const rootElement = document.getElementById("root");
const root = createRoot(rootElement);

root.render(
  <StrictMode>
    <App />
  </StrictMode>
);
