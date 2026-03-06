import { useState, useEffect, useMemo } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  TrendingUp,
  DollarSign,
  Package,
  Users,
  Clock,
  CreditCard,
  Award,
  AlertTriangle,
  Loader,
  Calendar,
  Menu,
  X as CloseIcon,
} from "lucide-react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import "./styles.css";

const SUPABASE_URL = "https://neccjeabseeojytjhnjr.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5lY2NqZWFic2Vlb2p5dGpobmpyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE0NDIwNTQsImV4cCI6MjA4NzAxODA1NH0.42PE_FMwQEP4JWHeIik1v9cddKs_DqW1ue3Do7YvKFw";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const COLORS = {
  primary: ["#667eea", "#764ba2"],
  green: ["#11998e", "#38ef7d"],
  orange: ["#fa709a", "#fee140"],
  red: ["#f093fb", "#f5576c"],
  blue: ["#4facfe", "#00f2fe"],
  purple: ["#a8edea", "#fed6e3"],
};

const CHART_COLORS = [
  "#667eea",
  "#11998e",
  "#fa709a",
  "#f093fb",
  "#4facfe",
  "#a8edea",
];

// ============================================
// STAT CARD RESPONSIVE
// ============================================
function StatCard({ title, value, subtitle, icon: Icon, gradient }) {
  return (
    <div
      style={{
        background: `linear-gradient(135deg, ${gradient[0]}, ${gradient[1]})`,
        borderRadius: "20px",
        padding: "20px",
        color: "white",
        boxShadow: "0 8px 25px rgba(0,0,0,0.15)",
        position: "relative",
        overflow: "hidden",
        minHeight: "140px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: "-10px",
          right: "-10px",
          opacity: 0.15,
        }}
      >
        <Icon size={80} />
      </div>
      <div style={{ position: "relative", zIndex: 1 }}>
        <div
          style={{
            fontSize: "12px",
            fontWeight: "600",
            opacity: 0.9,
            marginBottom: "8px",
            textTransform: "uppercase",
            letterSpacing: "0.5px",
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: "32px",
            fontWeight: "900",
            marginBottom: "4px",
            lineHeight: "1",
          }}
        >
          {value}
        </div>
        {subtitle && (
          <div style={{ fontSize: "11px", opacity: 0.85, marginTop: "8px" }}>
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================
// MAIN DASHBOARD
// ============================================
export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [periodo, setPeriodo] = useState("hoy");
  const [pedidos, setPedidos] = useState([]);
  const [productos, setProductos] = useState([]);
  const [menuAbierto, setMenuAbierto] = useState(false);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      setLoading(true);

      const { data: pedidosData } = await supabase
        .from("pedidos")
        .select("*, pedido_items(*)")
        .order("created_at", { ascending: false });

      setPedidos(pedidosData || []);

      const { data: productosData } = await supabase
        .from("productos")
        .select("*")
        .eq("activo", true);

      setProductos(productosData || []);
    } catch (err) {
      console.error("Error cargando datos:", err);
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // CALCULAR MÉTRICAS
  // ============================================
  const metricas = useMemo(() => {
    const ahora = new Date();
    const hoy = new Date(
      ahora.getFullYear(),
      ahora.getMonth(),
      ahora.getDate()
    );
    const hace7Dias = new Date(hoy.getTime() - 7 * 24 * 60 * 60 * 1000);
    const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1);

    let fechaInicio = hoy;
    if (periodo === "semana") fechaInicio = hace7Dias;
    if (periodo === "mes") fechaInicio = inicioMes;

    const pedidosFiltrados = pedidos.filter(
      (p) => new Date(p.created_at) >= fechaInicio
    );
    const pedidosCompletados = pedidosFiltrados.filter(
      (p) => p.estado === "completado"
    );

    const ventaTotal = pedidosCompletados.reduce(
      (sum, p) => sum + parseFloat(p.total || 0),
      0
    );
    const gananciaTotal = pedidosCompletados.reduce(
      (sum, p) => sum + parseFloat(p.ganancia || 0),
      0
    );
    const entregas = pedidosCompletados.length;
    const ticketPromedio = entregas > 0 ? ventaTotal / entregas : 0;

    const tiemposEntrega = pedidosCompletados
      .filter((p) => p.created_at && p.updated_at)
      .map((p) => {
        const inicio = new Date(p.created_at);
        const fin = new Date(p.updated_at);
        return (fin - inicio) / 60000;
      });
    const tiempoPromedio =
      tiemposEntrega.length > 0
        ? tiemposEntrega.reduce((sum, t) => sum + t, 0) / tiemposEntrega.length
        : 0;

    const valorInventario = productos.reduce((sum, p) => {
      const stock = parseFloat(p.stock_actual || 0);
      const precio = parseFloat(p.precio_costo || p.precio_venta || 0);
      return sum + stock * precio;
    }, 0);

    const creditoPendiente = pedidos
      .filter((p) => p.es_credito && !p.pagado_completamente)
      .reduce((sum, p) => sum + parseFloat(p.saldo_pendiente || 0), 0);

    const clientesUnicos = new Set(pedidosFiltrados.map((p) => p.cliente_id))
      .size;

    // Ventas por día - ÚLTIMOS 8 DÍAS (para comparar semana vs semana)
    const ventasPorDia = [];
    for (let i = 7; i >= 0; i--) {
      const fecha = new Date(hoy.getTime() - i * 24 * 60 * 60 * 1000);
      const pedidosDia = pedidos.filter((p) => {
        const pFecha = new Date(p.created_at);
        return (
          pFecha.getDate() === fecha.getDate() &&
          pFecha.getMonth() === fecha.getMonth() &&
          pFecha.getFullYear() === fecha.getFullYear() &&
          p.estado === "completado"
        );
      });
      const venta = pedidosDia.reduce(
        (sum, p) => sum + parseFloat(p.total || 0),
        0
      );
      ventasPorDia.push({
        dia: ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"][fecha.getDay()],
        venta: parseFloat(venta.toFixed(2)),
      });
    }

    // Pedidos por hora - MOSTRAR TODAS LAS 24 HORAS
    const pedidosPorHora = Array(24).fill(0);
    pedidosFiltrados.forEach((p) => {
      const hora = new Date(p.created_at).getHours();
      pedidosPorHora[hora]++;
    });

    // Crear array con todas las 24 horas (NO filtrar los 0)
    const datosPorHora = pedidosPorHora.map((count, hora) => ({
      hora: `${hora}h`,
      pedidos: count,
    }));

    // Método de pago
    const efectivo = pedidosFiltrados.filter((p) => !p.es_credito).length;
    const credito = pedidosFiltrados.filter((p) => p.es_credito).length;
    const metodosPago = [
      { name: "Efectivo", value: efectivo, color: CHART_COLORS[0] },
      { name: "Crédito", value: credito, color: CHART_COLORS[3] },
    ].filter((m) => m.value > 0);

    // Top 5 productos
    const inicioMesActual = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
    const pedidosMes = pedidos.filter(
      (p) =>
        new Date(p.created_at) >= inicioMesActual && p.estado === "completado"
    );

    const productosVendidos = {};
    pedidosMes.forEach((pedido) => {
      (pedido.pedido_items || []).forEach((item) => {
        if (!productosVendidos[item.producto_nombre]) {
          productosVendidos[item.producto_nombre] = 0;
        }
        productosVendidos[item.producto_nombre] += item.cantidad;
      });
    });

    const top5Productos = Object.entries(productosVendidos)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([nombre, cantidad]) => ({ nombre, cantidad }));

    // Top 5 clientes
    const gananciasPorCliente = {};
    pedidosMes.forEach((p) => {
      if (!gananciasPorCliente[p.cliente_nombre]) {
        gananciasPorCliente[p.cliente_nombre] = 0;
      }
      gananciasPorCliente[p.cliente_nombre] += parseFloat(p.ganancia || 0);
    });

    const top5Clientes = Object.entries(gananciasPorCliente)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([nombre, ganancia]) => ({
        nombre,
        ganancia: parseFloat(ganancia.toFixed(2)),
      }));

    // Stock crítico
    const stockCritico = productos
      .filter((p) => p.stock_actual <= p.stock_minimo && p.stock_actual > 0)
      .sort((a, b) => a.stock_actual - b.stock_actual)
      .slice(0, 5);

    return {
      ventaTotal,
      gananciaTotal,
      entregas,
      ticketPromedio,
      tiempoPromedio,
      valorInventario,
      creditoPendiente,
      clientesUnicos,
      ventasPorDia,
      datosPorHora,
      metodosPago,
      top5Productos,
      top5Clientes,
      stockCritico,
    };
  }, [pedidos, productos, periodo]);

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
            Cargando métricas...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #e0c3fc, #8ec5fc)",
        paddingBottom: "40px",
      }}
    >
      {/* Header Responsive */}
      <header
        style={{
          background: "white",
          boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
          position: "sticky",
          top: 0,
          zIndex: 100,
        }}
      >
        <div
          style={{ maxWidth: "1600px", margin: "0 auto", padding: "16px 20px" }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div style={{ flex: "1", minWidth: "200px" }}>
              <h1
                style={{
                  fontSize: "clamp(20px, 5vw, 32px)",
                  fontWeight: "900",
                  color: "#1f2937",
                  margin: 0,
                }}
              >
                📊 Dashboard
              </h1>
              <p
                style={{
                  fontSize: "12px",
                  color: "#6b7280",
                  marginTop: "4px",
                  display: window.innerWidth < 640 ? "none" : "block",
                }}
              >
                Análisis en tiempo real
              </p>
            </div>

            {/* Filtros - Stack en móvil, horizontal en desktop */}
            <div
              style={{
                display: "flex",
                gap: "8px",
                flexWrap: "wrap",
                justifyContent:
                  window.innerWidth < 640 ? "stretch" : "flex-end",
                width: window.innerWidth < 640 ? "100%" : "auto",
              }}
            >
              {["hoy", "semana", "mes"].map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriodo(p)}
                  className={periodo === p ? "bg-gradient-main" : ""}
                  style={{
                    padding: "10px 16px",
                    borderRadius: "10px",
                    border: periodo === p ? "none" : "2px solid #e5e7eb",
                    background: periodo === p ? undefined : "white",
                    color: periodo === p ? "white" : "#374151",
                    fontWeight: "bold",
                    cursor: "pointer",
                    textTransform: "capitalize",
                    fontSize: "14px",
                    flex: window.innerWidth < 640 ? "1" : "0 0 auto",
                    minWidth: window.innerWidth < 640 ? "0" : "auto",
                  }}
                >
                  {p === "hoy" ? "Hoy" : p === "semana" ? "Semana" : "Mes"}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <div style={{ maxWidth: "1600px", margin: "0 auto", padding: "20px" }}>
        {/* STATS CARDS - Responsive Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
            gap: "16px",
            marginBottom: "24px",
          }}
        >
          <StatCard
            title="💰 Venta Total"
            value={`$${metricas.ventaTotal.toFixed(2)}`}
            subtitle={`${metricas.entregas} pedidos`}
            icon={DollarSign}
            gradient={COLORS.primary}
          />
          <StatCard
            title="📈 Ganancia"
            value={`$${metricas.gananciaTotal.toFixed(2)}`}
            subtitle={`Margen: ${
              metricas.ventaTotal > 0
                ? (
                    (metricas.gananciaTotal / metricas.ventaTotal) *
                    100
                  ).toFixed(1)
                : 0
            }%`}
            icon={TrendingUp}
            gradient={COLORS.green}
          />
          <StatCard
            title="🚚 Entregas"
            value={metricas.entregas}
            subtitle="Completados"
            icon={Package}
            gradient={COLORS.blue}
          />
          <StatCard
            title="🎫 Ticket Promedio"
            value={`$${metricas.ticketPromedio.toFixed(2)}`}
            subtitle="Por pedido"
            icon={DollarSign}
            gradient={COLORS.orange}
          />
          <StatCard
            title="⏱️ Tiempo Entrega"
            value={`${Math.round(metricas.tiempoPromedio)}min`}
            subtitle="Promedio"
            icon={Clock}
            gradient={COLORS.purple}
          />
          <StatCard
            title="📦 Inventario"
            value={`$${metricas.valorInventario.toFixed(2)}`}
            subtitle={`${productos.length} productos`}
            icon={Package}
            gradient={COLORS.blue}
          />
          <StatCard
            title="💳 Crédito"
            value={`$${metricas.creditoPendiente.toFixed(2)}`}
            subtitle="Por cobrar"
            icon={CreditCard}
            gradient={COLORS.red}
          />
          <StatCard
            title="👥 Clientes"
            value={metricas.clientesUnicos}
            subtitle="Atendidos"
            icon={Users}
            gradient={COLORS.green}
          />
        </div>

        {/* GRÁFICAS - Stack en móvil */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              window.innerWidth < 1024 ? "1fr" : "repeat(2, 1fr)",
            gap: "20px",
            marginBottom: "24px",
          }}
        >
          {/* Ventas 7 días */}
          <div
            style={{
              background: "white",
              borderRadius: "20px",
              padding: "20px",
              boxShadow: "0 8px 30px rgba(0,0,0,0.08)",
            }}
          >
            <h3
              style={{
                fontSize: "16px",
                fontWeight: "900",
                color: "#1f2937",
                marginBottom: "16px",
              }}
            >
              📈 Ventas Últimos 8 Días
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={metricas.ventasPorDia}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="dia"
                  stroke="#6b7280"
                  style={{ fontSize: "12px" }}
                />
                <YAxis stroke="#6b7280" style={{ fontSize: "12px" }} />
                <Tooltip
                  contentStyle={{
                    background: "white",
                    border: "2px solid #e5e7eb",
                    borderRadius: "12px",
                    padding: "8px",
                    fontSize: "12px",
                  }}
                  formatter={(value) => [`$${value}`, "Venta"]}
                />
                <Line
                  type="monotone"
                  dataKey="venta"
                  stroke="#667eea"
                  strokeWidth={3}
                  dot={{ fill: "#667eea", r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Pedidos por hora */}
          <div
            style={{
              background: "white",
              borderRadius: "20px",
              padding: "20px",
              boxShadow: "0 8px 30px rgba(0,0,0,0.08)",
            }}
          >
            <h3
              style={{
                fontSize: "16px",
                fontWeight: "900",
                color: "#1f2937",
                marginBottom: "16px",
              }}
            >
              🕐 Pedidos por Hora
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={metricas.datosPorHora}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="hora"
                  stroke="#6b7280"
                  style={{ fontSize: "12px" }}
                />
                <YAxis stroke="#6b7280" style={{ fontSize: "12px" }} />
                <Tooltip
                  contentStyle={{
                    background: "white",
                    border: "2px solid #e5e7eb",
                    borderRadius: "12px",
                    padding: "8px",
                    fontSize: "12px",
                  }}
                  formatter={(value) => [value, "Pedidos"]}
                />
                <Bar dataKey="pedidos" fill="#11998e" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* TOP RANKINGS - Stack en móvil */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              window.innerWidth < 768 ? "1fr" : "repeat(2, 1fr)",
            gap: "20px",
            marginBottom: "24px",
          }}
        >
          {/* Top 5 Productos */}
          <div
            style={{
              background: "white",
              borderRadius: "20px",
              padding: "20px",
              boxShadow: "0 8px 30px rgba(0,0,0,0.08)",
            }}
          >
            <h3
              style={{
                fontSize: "16px",
                fontWeight: "900",
                color: "#1f2937",
                marginBottom: "16px",
              }}
            >
              🔥 Top 5 Productos
            </h3>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "10px" }}
            >
              {metricas.top5Productos.length > 0 ? (
                metricas.top5Productos.map((prod, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      padding: "10px",
                      background: "#f9fafb",
                      borderRadius: "10px",
                    }}
                  >
                    <div
                      style={{
                        width: "28px",
                        height: "28px",
                        borderRadius: "50%",
                        background: `linear-gradient(135deg, ${CHART_COLORS[idx]}, ${CHART_COLORS[idx]}88)`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: "900",
                        color: "white",
                        fontSize: "12px",
                        flexShrink: 0,
                      }}
                    >
                      {idx + 1}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: "700",
                          color: "#1f2937",
                          fontSize: "14px",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {prod.nombre}
                      </div>
                      <div style={{ fontSize: "11px", color: "#6b7280" }}>
                        {prod.cantidad} unidades
                      </div>
                    </div>
                    <div
                      style={{
                        fontSize: "18px",
                        fontWeight: "900",
                        color: CHART_COLORS[idx],
                        flexShrink: 0,
                      }}
                    >
                      {prod.cantidad}
                    </div>
                  </div>
                ))
              ) : (
                <p
                  style={{
                    textAlign: "center",
                    color: "#9ca3af",
                    padding: "20px",
                    fontSize: "14px",
                  }}
                >
                  No hay datos
                </p>
              )}
            </div>
          </div>

          {/* Top 5 Clientes */}
          <div
            style={{
              background: "white",
              borderRadius: "20px",
              padding: "20px",
              boxShadow: "0 8px 30px rgba(0,0,0,0.08)",
            }}
          >
            <h3
              style={{
                fontSize: "16px",
                fontWeight: "900",
                color: "#1f2937",
                marginBottom: "16px",
              }}
            >
              👑 Top 5 Clientes
            </h3>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "10px" }}
            >
              {metricas.top5Clientes.length > 0 ? (
                metricas.top5Clientes.map((cliente, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      padding: "10px",
                      background: "#f9fafb",
                      borderRadius: "10px",
                    }}
                  >
                    <div
                      style={{
                        width: "28px",
                        height: "28px",
                        borderRadius: "50%",
                        background: `linear-gradient(135deg, ${CHART_COLORS[idx]}, ${CHART_COLORS[idx]}88)`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: "900",
                        color: "white",
                        fontSize: "12px",
                        flexShrink: 0,
                      }}
                    >
                      {idx + 1}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: "700",
                          color: "#1f2937",
                          fontSize: "14px",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {cliente.nombre}
                      </div>
                      <div style={{ fontSize: "11px", color: "#6b7280" }}>
                        Ganancia generada
                      </div>
                    </div>
                    <div
                      style={{
                        fontSize: "16px",
                        fontWeight: "900",
                        color: CHART_COLORS[idx],
                        flexShrink: 0,
                      }}
                    >
                      ${cliente.ganancia}
                    </div>
                  </div>
                ))
              ) : (
                <p
                  style={{
                    textAlign: "center",
                    color: "#9ca3af",
                    padding: "20px",
                    fontSize: "14px",
                  }}
                >
                  No hay datos
                </p>
              )}
            </div>
          </div>
        </div>

        {/* ALERTAS */}
        {metricas.stockCritico.length > 0 && (
          <div
            style={{
              background: "white",
              borderRadius: "20px",
              padding: "20px",
              boxShadow: "0 8px 30px rgba(0,0,0,0.08)",
            }}
          >
            <h3
              style={{
                fontSize: "16px",
                fontWeight: "900",
                color: "#dc2626",
                marginBottom: "16px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <AlertTriangle size={20} />
              ⚠️ Stock Crítico
            </h3>
            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fill, minmax(min(100%, 180px), 1fr))",
                gap: "10px",
              }}
            >
              {metricas.stockCritico.map((prod) => (
                <div
                  key={prod.id}
                  style={{
                    padding: "12px",
                    background: "#fee2e2",
                    borderRadius: "10px",
                    border: "2px solid #fecaca",
                  }}
                >
                  <div
                    style={{
                      fontWeight: "700",
                      color: "#991b1b",
                      marginBottom: "4px",
                      fontSize: "13px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {prod.nombre}
                  </div>
                  <div style={{ fontSize: "12px", color: "#dc2626" }}>
                    Stock:{" "}
                    <span style={{ fontWeight: "900" }}>
                      {prod.stock_actual}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
