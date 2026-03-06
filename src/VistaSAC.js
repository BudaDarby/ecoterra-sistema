import { useState, useMemo, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { Search, Package, XCircle, Filter, MapPin, Loader } from "lucide-react";
import "./styles.css";

const SUPABASE_URL = "https://neccjeabseeojytjhnjr.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5lY2NqZWFic2Vlb2p5dGpobmpyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE0NDIwNTQsImV4cCI6MjA4NzAxODA1NH0.42PE_FMwQEP4JWHeIik1v9cddKs_DqW1ue3Do7YvKFw";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ============================================
// BÚSQUEDA MEJORADA
// ============================================
function searchProducts(query, productos) {
  if (!query) return productos;

  const q = query.toLowerCase().trim();

  const productsWithScore = productos.map((producto) => {
    const nombre = producto.nombre.toLowerCase();
    const sku = producto.sku.toLowerCase();
    const tags = (producto.tags || []).join(" ").toLowerCase();

    let score = 0;

    if (nombre === q) score += 1000;
    if (nombre.startsWith(q)) score += 500;
    if (nombre.includes(q)) score += 100;
    if (tags.includes(q)) score += 80;
    if (sku.includes(q)) score += 50;

    const queryWords = q.split(" ");
    queryWords.forEach((word) => {
      if (word.length >= 3 && tags.includes(word)) score += 30;
    });

    if (q.length >= 4) {
      const allWords = [nombre, ...(producto.tags || [])];
      allWords.forEach((word) => {
        if (typeof word === "string" && word.length >= 3) {
          const wordLower = word.toLowerCase();
          let matches = 0;
          for (let char of q) {
            if (wordLower.includes(char)) matches++;
          }
          if (matches / q.length >= 0.8) score += 10;
        }
      });
    }

    return { ...producto, searchScore: score };
  });

  return productsWithScore
    .filter((p) => p.searchScore > 0)
    .sort((a, b) => b.searchScore - a.searchScore);
}

// ============================================
// TARJETA DE PRODUCTO - RESPONSIVE
// ============================================
function ProductCard({ producto, categoria, isMobile }) {
  const stockTotal = producto.stock_actual || 0;

  const estado =
    producto.estado ||
    (stockTotal === 0
      ? "agotado"
      : stockTotal <= 10
      ? "bajo_stock"
      : "disponible");

  const estadoConfig = {
    disponible: {
      gradient: "bg-gradient-green",
      badge: "linear-gradient(135deg, #11998e 0%, #38ef7d 100%)",
      text: "Disponible",
      icon: "✓",
    },
    bajo_stock: {
      gradient: "bg-gradient-yellow",
      badge: "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
      text: "Bajo Stock",
      icon: "⚠️",
    },
    agotado: {
      gradient: "bg-gradient-red",
      badge: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
      text: "Agotado",
      icon: "✕",
    },
  };

  const config = estadoConfig[estado];

  const imagenUrl =
    producto.imagen_thumb ||
    producto.imagen_full ||
    "https://via.placeholder.com/400x400?text=Sin+Imagen";

  return (
    <div
      style={{
        background: "white",
        borderRadius: isMobile ? "16px" : "24px",
        overflow: "hidden",
        boxShadow: "0 4px 15px rgba(0,0,0,0.08)",
        transition: "transform 0.2s, box-shadow 0.2s",
        position: "relative",
      }}
      onMouseEnter={(e) => {
        if (!isMobile) {
          e.currentTarget.style.transform = "translateY(-4px)";
          e.currentTarget.style.boxShadow = "0 8px 25px rgba(0,0,0,0.15)";
        }
      }}
      onMouseLeave={(e) => {
        if (!isMobile) {
          e.currentTarget.style.transform = "translateY(0)";
          e.currentTarget.style.boxShadow = "0 4px 15px rgba(0,0,0,0.08)";
        }
      }}
    >
      {/* Imagen */}
      <div
        style={{
          position: "relative",
          background: "white",
          height: isMobile ? "200px" : "280px",
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: isMobile ? "12px" : "16px",
        }}
      >
        <img
          src={imagenUrl}
          alt={producto.nombre}
          style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
          onError={(e) => {
            e.target.src =
              "https://via.placeholder.com/400x400?text=Sin+Imagen";
          }}
        />
      </div>

      {/* Contenido */}
      <div style={{ padding: isMobile ? "16px" : "24px" }}>
        {/* Badge de estado - INTEGRADO EN CONTENIDO */}
        <div style={{ marginBottom: isMobile ? "10px" : "12px" }}>
          <span
            style={{
              background: config.badge,
              color: "white",
              padding: isMobile ? "6px 12px" : "8px 16px",
              borderRadius: isMobile ? "8px" : "12px",
              fontWeight: "bold",
              fontSize: isMobile ? "11px" : "13px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <span style={{ fontSize: isMobile ? "14px" : "16px" }}>
              {config.icon}
            </span>
            {config.text}
          </span>
        </div>

        {/* Nombre */}
        <h3
          style={{
            fontWeight: "900",
            fontSize: isMobile ? "16px" : "20px",
            color: "#1f2937",
            marginBottom: isMobile ? "12px" : "16px",
            lineHeight: "1.3",
            minHeight: isMobile ? "auto" : "60px",
          }}
        >
          {producto.nombre}
        </h3>

        {/* Precio DESTACADO */}
        {producto.precio_venta && (
          <div
            className="bg-gradient-main"
            style={{
              borderRadius: isMobile ? "12px" : "16px",
              padding: isMobile ? "14px" : "20px",
              textAlign: "center",
              marginBottom: isMobile ? "12px" : "16px",
              color: "white",
              boxShadow: "0 4px 15px rgba(102,126,234,0.3)",
            }}
          >
            <div
              style={{
                fontSize: isMobile ? "28px" : "36px",
                fontWeight: "900",
                marginBottom: "4px",
              }}
            >
              ${parseFloat(producto.precio_venta).toFixed(2)}
            </div>
            <div
              style={{
                fontSize: isMobile ? "11px" : "12px",
                opacity: 0.9,
                fontWeight: "600",
              }}
            >
              Precio de Venta
            </div>
          </div>
        )}

        {/* SKU */}
        <div
          style={{
            textAlign: "center",
            fontSize: "11px",
            color: "#9ca3af",
            marginBottom: isMobile ? "12px" : "16px",
            fontWeight: "600",
            letterSpacing: "0.5px",
          }}
        >
          SKU: {producto.sku}
        </div>

        {/* Stock y ubicación */}
        <div
          style={{
            background: "#f9fafb",
            borderRadius: isMobile ? "12px" : "16px",
            padding: isMobile ? "12px" : "16px",
            marginBottom: isMobile ? "10px" : "12px",
          }}
        >
          {producto.ubicacion && (
            <div
              style={{
                fontSize: isMobile ? "12px" : "13px",
                fontWeight: "700",
                color: "#374151",
                marginBottom: isMobile ? "10px" : "12px",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <MapPin size={isMobile ? 12 : 14} />
              {producto.ubicacion}
            </div>
          )}

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              paddingTop: isMobile ? "10px" : "12px",
              borderTop: "2px solid #e5e7eb",
            }}
          >
            <span
              style={{
                fontSize: isMobile ? "12px" : "14px",
                fontWeight: "700",
                color: "#6b7280",
              }}
            >
              STOCK:
            </span>
            <span
              style={{
                fontSize: isMobile ? "24px" : "32px",
                fontWeight: "900",
                color:
                  estado === "agotado"
                    ? "#ef4444"
                    : estado === "bajo_stock"
                    ? "#f97316"
                    : "#22c55e",
              }}
            >
              {stockTotal}
            </span>
          </div>
        </div>

        {/* Categoría */}
        {categoria && (
          <div
            style={{
              textAlign: "center",
              fontSize: "11px",
              color: "#9ca3af",
              paddingTop: isMobile ? "10px" : "12px",
              borderTop: "1px solid #e5e7eb",
              fontWeight: "600",
            }}
          >
            {categoria.nombre}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL - RESPONSIVE
// ============================================
export default function VistaSAC() {
  const [busqueda, setBusqueda] = useState("");
  const [categoriaFiltro, setCategoriaFiltro] = useState("todas");
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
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

  useEffect(() => {
    async function cargarDatos() {
      try {
        setLoading(true);

        const { data: categoriasData, error: categoriasError } = await supabase
          .from("categorias")
          .select("*")
          .eq("activa", true)
          .order("nombre");

        if (categoriasError) throw categoriasError;
        setCategorias(categoriasData || []);

        const { data: productosData, error: productosError } = await supabase
          .from("productos")
          .select(`*, categorias (id, nombre, icono)`)
          .eq("activo", true)
          .order("nombre");

        if (productosError) throw productosError;
        setProductos(productosData || []);
      } catch (err) {
        console.error("Error cargando datos:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    cargarDatos();

    const subscription = supabase
      .channel("productos_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "productos" },
        () => {
          cargarDatos();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const productosFiltrados = useMemo(() => {
    let filtered = productos;

    if (categoriaFiltro !== "todas") {
      filtered = filtered.filter((p) => p.categoria_id === categoriaFiltro);
    }

    if (busqueda) {
      filtered = searchProducts(busqueda, filtered);
    }

    return filtered;
  }, [busqueda, categoriaFiltro, productos]);

  const stats = useMemo(() => {
    const disponibles = productosFiltrados.filter(
      (p) => (p.stock_actual || 0) > 10
    ).length;
    const bajoStock = productosFiltrados.filter((p) => {
      const stock = p.stock_actual || 0;
      return stock > 0 && stock <= 10;
    }).length;
    const agotados = productosFiltrados.filter(
      (p) => (p.stock_actual || 0) === 0
    ).length;

    return {
      disponibles,
      bajoStock,
      agotados,
      total: productosFiltrados.length,
    };
  }, [productosFiltrados]);

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "linear-gradient(135deg, #667eea, #764ba2)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ textAlign: "center", color: "white" }}>
          <Loader
            size={64}
            className="animate-spin"
            style={{ margin: "0 auto 16px" }}
          />
          <p style={{ fontSize: "18px", fontWeight: "600" }}>
            Cargando inventario...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "linear-gradient(135deg, #f093fb, #f5576c)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "20px",
        }}
      >
        <div
          style={{
            background: "white",
            borderRadius: "24px",
            boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
            padding: "48px",
            maxWidth: "500px",
            textAlign: "center",
          }}
        >
          <XCircle
            size={64}
            style={{ color: "#ef4444", margin: "0 auto 16px" }}
          />
          <h2
            style={{
              fontSize: "24px",
              fontWeight: "900",
              color: "#1f2937",
              marginBottom: "8px",
            }}
          >
            Error al cargar datos
          </h2>
          <p style={{ color: "#6b7280", marginBottom: "24px" }}>{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-gradient-main"
            style={{
              color: "white",
              padding: "16px 32px",
              borderRadius: "12px",
              border: "none",
              fontWeight: "bold",
              cursor: "pointer",
              fontSize: "16px",
            }}
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #e0c3fc, #8ec5fc)",
      }}
    >
      {/* Header - RESPONSIVE */}
      <header
        style={{
          background: "white",
          boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
        }}
      >
        <div
          style={{
            maxWidth: "1400px",
            margin: "0 auto",
            padding: isMobile ? "16px 20px" : "24px 32px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: isMobile ? "column" : "row",
              gap: isMobile ? "12px" : "0",
              alignItems: isMobile ? "flex-start" : "center",
              justifyContent: "space-between",
            }}
          >
            <div>
              <h1
                style={{
                  fontSize: isMobile ? "24px" : "32px",
                  fontWeight: "900",
                  color: "#1f2937",
                  margin: 0,
                }}
              >
                📦 Inventario SAC
              </h1>
              <p
                style={{
                  fontSize: isMobile ? "12px" : "14px",
                  color: "#6b7280",
                  marginTop: "4px",
                }}
              >
                Sistema de Atención al Cliente
              </p>
            </div>
            <div style={{ textAlign: isMobile ? "left" : "right" }}>
              <p
                style={{
                  fontSize: isMobile ? "12px" : "14px",
                  color: "#374151",
                  fontWeight: "600",
                }}
              >
                Usuario: <span style={{ color: "#667eea" }}>SAC Operador</span>
              </p>
              <p
                style={{
                  fontSize: isMobile ? "11px" : "12px",
                  color: "#22c55e",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: isMobile ? "flex-start" : "flex-end",
                  gap: "4px",
                  marginTop: "4px",
                }}
              >
                <span
                  style={{
                    width: "8px",
                    height: "8px",
                    background: "#22c55e",
                    borderRadius: "50%",
                    display: "inline-block",
                  }}
                ></span>
                Conectado en tiempo real
              </p>
            </div>
          </div>
        </div>
      </header>

      <div
        style={{
          maxWidth: "1400px",
          margin: "0 auto",
          padding: isMobile ? "20px 16px" : "32px",
        }}
      >
        {/* Búsqueda y filtros - RESPONSIVE */}
        <div
          style={{
            background: "white",
            borderRadius: isMobile ? "16px" : "24px",
            boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
            padding: isMobile ? "16px" : "24px",
            marginBottom: isMobile ? "20px" : "24px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: isMobile ? "column" : "row",
              gap: isMobile ? "10px" : "12px",
              marginBottom: isMobile ? "16px" : "20px",
            }}
          >
            {/* Búsqueda - CON LUPA CONDICIONAL */}
            <div style={{ flex: 1, position: "relative" }}>
              {!busqueda && (
                <Search
                  size={18}
                  style={{
                    position: "absolute",
                    left: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "#9ca3af",
                    pointerEvents: "none",
                  }}
                />
              )}
              <input
                type="text"
                placeholder="Buscar..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                style={{
                  width: "100%",
                  paddingLeft: busqueda ? "14px" : "40px",
                  padding: isMobile ? "12px" : "14px",
                  border: "2px solid #e5e7eb",
                  borderRadius: "10px",
                  fontSize: isMobile ? "14px" : "15px",
                  fontWeight: "600",
                  outline: "none",
                  boxSizing: "border-box",
                  transition: "padding-left 0.2s ease",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#667eea")}
                onBlur={(e) => (e.target.style.borderColor = "#e5e7eb")}
              />
            </div>

            {/* Filtro - MÁS COMPACTO */}
            <select
              value={categoriaFiltro}
              onChange={(e) => setCategoriaFiltro(e.target.value)}
              style={{
                padding: isMobile ? "12px 14px" : "14px 18px",
                border: "2px solid #e5e7eb",
                borderRadius: "10px",
                fontSize: isMobile ? "13px" : "14px",
                fontWeight: "600",
                background: "white",
                cursor: "pointer",
                outline: "none",
                minWidth: isMobile ? "100%" : "180px",
                maxWidth: isMobile ? "100%" : "220px",
                color: "#374151",
                boxSizing: "border-box",
              }}
            >
              <option value="todas">🏷️ Todas</option>
              {categorias.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.icono} {cat.nombre}
                </option>
              ))}
            </select>
          </div>

          {/* Stats - RESPONSIVE 2x2 en móvil */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: isMobile
                ? "repeat(2, 1fr)"
                : "repeat(4, 1fr)",
              gap: isMobile ? "10px" : "16px",
            }}
          >
            <div
              style={{
                background: "linear-gradient(135deg, #667eea, #764ba2)",
                borderRadius: isMobile ? "12px" : "16px",
                padding: isMobile ? "16px 12px" : "24px",
                textAlign: "center",
                color: "white",
                boxShadow: "0 4px 15px rgba(102,126,234,0.3)",
              }}
            >
              <div
                style={{
                  fontSize: isMobile ? "32px" : "48px",
                  fontWeight: "900",
                  marginBottom: "4px",
                }}
              >
                {stats.total}
              </div>
              <div
                style={{
                  fontSize: isMobile ? "10px" : "12px",
                  opacity: 0.9,
                  fontWeight: "600",
                }}
              >
                Total
              </div>
            </div>
            <div
              style={{
                background: "linear-gradient(135deg, #11998e, #38ef7d)",
                borderRadius: isMobile ? "12px" : "16px",
                padding: isMobile ? "16px 12px" : "24px",
                textAlign: "center",
                color: "white",
                boxShadow: "0 4px 15px rgba(17,153,142,0.3)",
              }}
            >
              <div
                style={{
                  fontSize: isMobile ? "32px" : "48px",
                  fontWeight: "900",
                  marginBottom: "4px",
                }}
              >
                {stats.disponibles}
              </div>
              <div
                style={{
                  fontSize: isMobile ? "10px" : "12px",
                  opacity: 0.9,
                  fontWeight: "600",
                }}
              >
                Disponibles
              </div>
            </div>
            <div
              style={{
                background: "linear-gradient(135deg, #fa709a, #fee140)",
                borderRadius: isMobile ? "12px" : "16px",
                padding: isMobile ? "16px 12px" : "24px",
                textAlign: "center",
                color: "white",
                boxShadow: "0 4px 15px rgba(250,112,154,0.3)",
              }}
            >
              <div
                style={{
                  fontSize: isMobile ? "32px" : "48px",
                  fontWeight: "900",
                  marginBottom: "4px",
                }}
              >
                {stats.bajoStock}
              </div>
              <div
                style={{
                  fontSize: isMobile ? "10px" : "12px",
                  opacity: 0.9,
                  fontWeight: "600",
                }}
              >
                Bajo Stock
              </div>
            </div>
            <div
              style={{
                background: "linear-gradient(135deg, #f093fb, #f5576c)",
                borderRadius: isMobile ? "12px" : "16px",
                padding: isMobile ? "16px 12px" : "24px",
                textAlign: "center",
                color: "white",
                boxShadow: "0 4px 15px rgba(240,147,251,0.3)",
              }}
            >
              <div
                style={{
                  fontSize: isMobile ? "32px" : "48px",
                  fontWeight: "900",
                  marginBottom: "4px",
                }}
              >
                {stats.agotados}
              </div>
              <div
                style={{
                  fontSize: isMobile ? "10px" : "12px",
                  opacity: 0.9,
                  fontWeight: "600",
                }}
              >
                Agotados
              </div>
            </div>
          </div>
        </div>

        {/* Grid de productos - RESPONSIVE */}
        {productos.length === 0 ? (
          <div
            style={{
              background: "white",
              borderRadius: isMobile ? "16px" : "24px",
              boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
              padding: isMobile ? "40px 20px" : "80px 32px",
              textAlign: "center",
            }}
          >
            <Package
              size={isMobile ? 60 : 80}
              style={{ color: "#d1d5db", margin: "0 auto 16px" }}
            />
            <h3
              style={{
                fontSize: isMobile ? "18px" : "24px",
                fontWeight: "700",
                color: "#6b7280",
                marginBottom: "8px",
              }}
            >
              No hay productos en el inventario
            </h3>
            <p
              style={{ color: "#9ca3af", fontSize: isMobile ? "13px" : "15px" }}
            >
              Usa la vista Admin para agregar productos
            </p>
          </div>
        ) : productosFiltrados.length === 0 ? (
          <div
            style={{
              background: "white",
              borderRadius: isMobile ? "16px" : "24px",
              boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
              padding: isMobile ? "40px 20px" : "80px 32px",
              textAlign: "center",
            }}
          >
            <Search
              size={isMobile ? 60 : 80}
              style={{ color: "#d1d5db", margin: "0 auto 16px" }}
            />
            <h3
              style={{
                fontSize: isMobile ? "18px" : "24px",
                fontWeight: "700",
                color: "#6b7280",
                marginBottom: "8px",
              }}
            >
              No se encontraron productos
            </h3>
            <p
              style={{ color: "#9ca3af", fontSize: isMobile ? "13px" : "15px" }}
            >
              Intenta con otra búsqueda o categoría
            </p>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: isMobile
                ? "1fr"
                : "repeat(auto-fill, minmax(320px, 1fr))",
              gap: isMobile ? "16px" : "24px",
            }}
          >
            {productosFiltrados.map((producto) => {
              const categoria = producto.categorias;
              return (
                <ProductCard
                  key={producto.id}
                  producto={producto}
                  categoria={categoria}
                  isMobile={isMobile}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
