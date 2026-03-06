import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import {
  Search,
  Plus,
  Truck,
  Trash2,
  Loader,
  X,
  LayoutGrid,
  List,
  Clock,
  Edit2,
  MapPin,
} from "lucide-react";
import "./styles.css";

const SUPABASE_URL = "https://neccjeabseeojytjhnjr.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5lY2NqZWFic2Vlb2p5dGpobmpyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE0NDIwNTQsImV4cCI6MjA4NzAxODA1NH0.42PE_FMwQEP4JWHeIik1v9cddKs_DqW1ue3Do7YvKFw";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const ESTADOS = {
  pendiente: { label: "Nuevo", cssClass: "bg-gradient-red", icon: "🔥" },
  en_preparacion: {
    label: "Preparando",
    cssClass: "bg-gradient-yellow",
    icon: "📦",
  },
  en_camino: { label: "En Ruta", cssClass: "bg-gradient-purple", icon: "🚗" },
  entregado: { label: "Entregado", cssClass: "bg-gradient-green", icon: "🏠" },
  completado: { label: "Pagado", cssClass: "bg-gradient-gray", icon: "💰" },
  cancelado: { label: "Cancelado", cssClass: "bg-gradient-dark", icon: "❌" },
};

const COLUMNAS_KANBAN = [
  "pendiente",
  "en_preparacion",
  "en_camino",
  "entregado",
  "completado",
];

// ============================================
// HOOK: TIMER EN TIEMPO REAL - CON TIMEZONE FIX
// ============================================
function useTimer(pedido) {
  const [tiempo, setTiempo] = useState("");
  const [color, setColor] = useState("#22c55e");

  useEffect(() => {
    const calcular = () => {
      // FIX 1: Agregar 'Z' para forzar interpretación UTC -> Local
      const inicio = new Date(pedido.created_at + "Z");
      let fin;

      if (pedido.estado === "entregado" || pedido.estado === "completado") {
        fin = new Date(pedido.updated_at + "Z");
      } else {
        fin = new Date();
      }

      const diffMs = fin.getTime() - inicio.getTime();
      const minutos = Math.floor(diffMs / 60000);
      const minutosAbs = Math.abs(minutos);

      if (pedido.estado !== "entregado" && pedido.estado !== "completado") {
        if (minutosAbs < 10) {
          setColor("#22c55e");
        } else if (minutosAbs >= 10 && minutosAbs <= 15) {
          setColor("#f97316");
        } else {
          setColor("#ef4444");
        }
      } else {
        setColor("#6b7280");
      }

      if (minutosAbs < 60) {
        setTiempo(`${minutosAbs}min`);
      } else if (minutosAbs < 1440) {
        const horas = Math.floor(minutosAbs / 60);
        const mins = minutosAbs % 60;
        setTiempo(`${horas}h ${mins}min`);
      } else {
        const dias = Math.floor(minutosAbs / 1440);
        const horas = Math.floor((minutosAbs % 1440) / 60);
        setTiempo(`${dias}d ${horas}h`);
      }
    };

    calcular();

    if (pedido.estado !== "entregado" && pedido.estado !== "completado") {
      const interval = setInterval(calcular, 60000);
      return () => clearInterval(interval);
    }
  }, [pedido.created_at, pedido.updated_at, pedido.estado]);

  return { tiempo, color };
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================
export default function SistemaPedidosSAC() {
  const [pedidos, setPedidos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState("activos");
  const [showCrear, setShowCrear] = useState(false);
  const [showDetalle, setShowDetalle] = useState(false);
  const [showEditar, setShowEditar] = useState(false);
  const [showEntregas, setShowEntregas] = useState(false);
  const [pedidoActual, setPedidoActual] = useState(null);

  useEffect(() => {
    cargar();
  }, []);

  const cargar = async () => {
    const { data } = await supabase
      .from("pedidos")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    setPedidos(data || []);
    setLoading(false);
  };

  const filtrados = pedidos.filter((p) => {
    if (p.estado === "completado") {
      const ahora = new Date();
      const actualizado = new Date(p.updated_at + "Z"); // FIX: timezone
      const diffMinutos = (ahora - actualizado) / 60000;
      if (diffMinutos > 15) return false;
    }

    if (filtro === "activos")
      return !["completado", "cancelado"].includes(p.estado);
    if (filtro === "todos") return true;
    return p.estado === filtro;
  });

  const onDragEnd = async (result) => {
    if (!result.destination) return;

    const nuevoEstado = result.destination.droppableId;
    const pedidoId = result.draggableId;

    await supabase
      .from("pedidos")
      .update({ estado: nuevoEstado })
      .eq("id", pedidoId);

    setPedidos((prev) =>
      prev.map((p) => (p.id === pedidoId ? { ...p, estado: nuevoEstado } : p))
    );
  };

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
        <Loader size={64} style={{ color: "white" }} className="animate-spin" />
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
      {/* Header */}
      <div
        style={{ background: "white", boxShadow: "0 4px 15px rgba(0,0,0,0.1)" }}
      >
        <div
          style={{
            maxWidth: "100%",
            margin: "0 auto",
            padding: "24px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h1 style={{ fontSize: "36px", fontWeight: "900", margin: 0 }}>
            🛒 Pedidos
          </h1>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            <button
              onClick={() => setShowEntregas(true)}
              className="bg-gradient-purple"
              style={{
                color: "white",
                padding: "16px 24px",
                borderRadius: "16px",
                border: "none",
                fontWeight: "bold",
                fontSize: "16px",
                cursor: "pointer",
                boxShadow: "0 4px 15px rgba(0,0,0,0.2)",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Truck size={20} />
              Entregas Hoy
            </button>
            <button
              onClick={() => setShowCrear(true)}
              className="bg-gradient-main"
              style={{
                color: "white",
                padding: "16px 32px",
                borderRadius: "16px",
                border: "none",
                fontWeight: "bold",
                fontSize: "18px",
                cursor: "pointer",
                boxShadow: "0 4px 15px rgba(0,0,0,0.2)",
              }}
            >
              + Nuevo
            </button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: "100%", margin: "0 auto", padding: "32px 24px" }}>
        {/* Stats */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "16px",
            marginBottom: "32px",
          }}
        >
          <div
            style={{
              background: "white",
              borderRadius: "20px",
              padding: "24px",
              textAlign: "center",
              boxShadow: "0 4px 10px rgba(0,0,0,0.05)",
            }}
          >
            <div
              style={{ fontSize: "12px", color: "#666", fontWeight: "bold" }}
            >
              ACTIVOS
            </div>
            <div
              style={{ fontSize: "48px", fontWeight: "900", color: "#3b82f6" }}
            >
              {
                pedidos.filter(
                  (p) => !["completado", "cancelado"].includes(p.estado)
                ).length
              }
            </div>
          </div>
          <div
            style={{
              background: "white",
              borderRadius: "20px",
              padding: "24px",
              textAlign: "center",
              boxShadow: "0 4px 10px rgba(0,0,0,0.05)",
            }}
          >
            <div
              style={{ fontSize: "12px", color: "#666", fontWeight: "bold" }}
            >
              HOY
            </div>
            <div
              style={{ fontSize: "48px", fontWeight: "900", color: "#22c55e" }}
            >
              {
                pedidos.filter(
                  (p) =>
                    new Date(p.created_at + "Z").toDateString() === // FIX: timezone
                    new Date().toDateString()
                ).length
              }
            </div>
          </div>
          <div
            style={{
              background: "white",
              borderRadius: "20px",
              padding: "24px",
              textAlign: "center",
              boxShadow: "0 4px 10px rgba(0,0,0,0.05)",
            }}
          >
            <div
              style={{ fontSize: "12px", color: "#666", fontWeight: "bold" }}
            >
              CRÉDITO
            </div>
            <div
              style={{ fontSize: "32px", fontWeight: "900", color: "#f97316" }}
            >
              $
              {pedidos
                .filter((p) => p.es_credito && !p.pagado_completamente)
                .reduce((s, p) => s + parseFloat(p.saldo_pendiente), 0)
                .toFixed(2)}
            </div>
          </div>
        </div>

        {/* Vista Kanban */}
        <DragDropContext onDragEnd={onDragEnd}>
          <div
            style={{
              overflowX: "auto",
              overflowY: "visible",
              WebkitOverflowScrolling: "touch",
              scrollSnapType: "x mandatory",
              paddingBottom: "16px",
              marginLeft: "-20px",
              marginRight: "-20px",
              paddingLeft: "20px",
              paddingRight: "20px",
            }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  window.innerWidth < 768
                    ? "repeat(5, minmax(280px, 1fr))"
                    : "repeat(5, 1fr)",
                gap: "16px",
                minWidth: window.innerWidth < 768 ? "1400px" : "auto",
              }}
            >
              {COLUMNAS_KANBAN.map((estadoKey) => {
                const info = ESTADOS[estadoKey];
                const pedidosColumna = pedidos.filter(
                  (p) => p.estado === estadoKey
                );

                return (
                  <Droppable key={estadoKey} droppableId={estadoKey}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        style={{
                          background: snapshot.isDraggingOver
                            ? "#f0f0f0"
                            : "white",
                          borderRadius: "16px",
                          padding: "16px",
                          minHeight: "500px",
                          boxShadow: "0 4px 10px rgba(0,0,0,0.05)",
                          scrollSnapAlign: "start",
                        }}
                      >
                        <div
                          className={info.cssClass}
                          style={{
                            borderRadius: "12px",
                            padding: "12px",
                            marginBottom: "16px",
                            color: "white",
                            textAlign: "center",
                          }}
                        >
                          <div
                            style={{ fontSize: "24px", marginBottom: "4px" }}
                          >
                            {info.icon}
                          </div>
                          <div style={{ fontWeight: "bold", fontSize: "13px" }}>
                            {info.label}
                          </div>
                          <div style={{ fontSize: "20px", fontWeight: "900" }}>
                            {pedidosColumna.length}
                          </div>
                        </div>

                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "12px",
                          }}
                        >
                          {pedidosColumna.map((pedido, index) => (
                            <Draggable
                              key={pedido.id}
                              draggableId={pedido.id}
                              index={index}
                            >
                              {(provided, snapshot) => (
                                <CardPedidoKanban
                                  pedido={pedido}
                                  provided={provided}
                                  snapshot={snapshot}
                                  onClick={() => {
                                    setPedidoActual(pedido);
                                    setShowDetalle(true);
                                  }}
                                />
                              )}
                            </Draggable>
                          ))}
                          {provided.placeholder}
                        </div>
                      </div>
                    )}
                  </Droppable>
                );
              })}
            </div>
          </div>

          {window.innerWidth < 768 && (
            <div
              style={{
                textAlign: "center",
                marginTop: "12px",
                fontSize: "12px",
                color: "#6b7280",
                fontWeight: "600",
              }}
            >
              ← Desliza para ver más columnas →
            </div>
          )}
        </DragDropContext>
      </div>

      {showCrear && (
        <ModalCrear
          onClose={() => setShowCrear(false)}
          onCrear={() => {
            setShowCrear(false);
            cargar();
          }}
        />
      )}
      {showDetalle && pedidoActual && (
        <ModalDetalle
          pedido={pedidoActual}
          onClose={() => {
            setShowDetalle(false);
            setPedidoActual(null);
          }}
          onActualizar={cargar}
          onEditar={() => {
            setShowDetalle(false);
            setShowEditar(true);
          }}
        />
      )}
      {showEditar && pedidoActual && (
        <ModalEditar
          pedido={pedidoActual}
          onClose={() => {
            setShowEditar(false);
            setPedidoActual(null);
          }}
          onActualizar={() => {
            setShowEditar(false);
            setPedidoActual(null);
            cargar();
          }}
        />
      )}
      {showEntregas && (
        <ModalEntregasDelDia
          pedidos={pedidos}
          onClose={() => setShowEntregas(false)}
          onVerDetalle={(pedido) => {
            setPedidoActual(pedido);
            setShowEntregas(false);
            setShowDetalle(true);
          }}
        />
      )}
    </div>
  );
}

// ============================================
// CARD PEDIDO - VISTA KANBAN
// ============================================
function CardPedidoKanban({ pedido, provided, snapshot, onClick }) {
  const { tiempo, color } = useTimer(pedido);

  return (
    <div
      ref={provided.innerRef}
      {...provided.draggableProps}
      {...provided.dragHandleProps}
      onClick={onClick}
      style={{
        ...provided.draggableProps.style,
        background: snapshot.isDragging ? "#e3f2fd" : "white",
        border: "2px solid #e0e0e0",
        borderRadius: "12px",
        padding: "12px",
        cursor: "grab",
        boxShadow: snapshot.isDragging
          ? "0 8px 20px rgba(0,0,0,0.2)"
          : "0 2px 4px rgba(0,0,0,0.05)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          marginBottom: "8px",
        }}
      >
        <div
          style={{
            background: color,
            color: "white",
            padding: "4px 8px",
            borderRadius: "8px",
            fontSize: "11px",
            fontWeight: "bold",
            display: "flex",
            alignItems: "center",
            gap: "4px",
          }}
        >
          <Clock size={12} />
          {tiempo}
        </div>
      </div>

      <div
        style={{
          fontSize: "15px",
          fontWeight: "900",
          marginBottom: "4px",
          color: "#333",
        }}
      >
        📍 C{pedido.cliente_cluster}-P{pedido.cliente_poligono}-#
        {pedido.cliente_casa}
      </div>

      <div
        style={{
          fontSize: "13px",
          fontWeight: "600",
          marginBottom: "8px",
          color: "#666",
        }}
      >
        {pedido.cliente_nombre}
      </div>

      <div style={{ fontSize: "20px", fontWeight: "900", color: "#333" }}>
        ${parseFloat(pedido.total).toFixed(2)}
      </div>

      {pedido.es_credito && (
        <div
          style={{
            marginTop: "8px",
            background: "#fff3cd",
            borderRadius: "8px",
            padding: "6px",
            fontSize: "11px",
            fontWeight: "bold",
            color: "#856404",
          }}
        >
          💳 ${parseFloat(pedido.saldo_pendiente).toFixed(2)}
        </div>
      )}
    </div>
  );
}

// ============================================
// MODAL DETALLE - CON EDITAR CLIENTE INLINE
// ============================================
function ModalDetalle({ pedido, onClose, onActualizar, onEditar }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [montoPago, setMontoPago] = useState("");
  const [mostrarPago, setMostrarPago] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // FIX 2: Estados para editar cliente
  const [editandoCliente, setEditandoCliente] = useState(false);
  const [clienteEditado, setClienteEditado] = useState({
    nombre: pedido.cliente_nombre,
    telefono: pedido.cliente_telefono,
    cluster: pedido.cliente_cluster,
    poligono: pedido.cliente_poligono,
    casa: pedido.cliente_casa,
  });

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  useEffect(() => {
    cargarDetalle();
  }, []);

  const cargarDetalle = async () => {
    const { data } = await supabase
      .from("pedido_items")
      .select("*")
      .eq("pedido_id", pedido.id);
    setItems(data || []);
    setLoading(false);
  };

  const registrarPago = async () => {
    const monto = parseFloat(montoPago);
    if (!monto) return;
    await supabase
      .from("pagos")
      .insert({ pedido_id: pedido.id, monto, metodo_pago: "efectivo" });
    alert("✅ Pago registrado");
    setMontoPago("");
    setMostrarPago(false);
    onActualizar();
  };

  const completar = async () => {
    await supabase
      .from("pedidos")
      .update({ estado: "completado", monto_pagado: parseFloat(pedido.total) })
      .eq("id", pedido.id);
    alert("✅ Pedido completado");
    onActualizar();
    onClose();
  };

  // FIX 2: Guardar cliente editado
  const guardarCliente = async () => {
    // Actualizar en tabla clientes
    await supabase
      .from("clientes")
      .update({
        nombre: clienteEditado.nombre,
        telefono: clienteEditado.telefono,
        cluster: parseInt(clienteEditado.cluster) || 0,
        poligono: parseInt(clienteEditado.poligono) || 0,
        casa: parseInt(clienteEditado.casa) || 0,
      })
      .eq("id", pedido.cliente_id);

    // Actualizar en el pedido actual
    await supabase
      .from("pedidos")
      .update({
        cliente_nombre: clienteEditado.nombre,
        cliente_telefono: clienteEditado.telefono,
        cliente_cluster: parseInt(clienteEditado.cluster) || 0,
        cliente_poligono: parseInt(clienteEditado.poligono) || 0,
        cliente_casa: parseInt(clienteEditado.casa) || 0,
      })
      .eq("id", pedido.id);

    alert("✅ Cliente actualizado");
    setEditandoCliente(false);
    onActualizar();
    onClose();
  };

  const info = ESTADOS[pedido.estado];

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.8)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: isMobile ? "0" : "20px",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "white",
          borderRadius: isMobile ? "0" : "24px",
          maxWidth: "600px",
          width: "100%",
          maxHeight: isMobile ? "100vh" : "90vh",
          height: isMobile ? "100vh" : "auto",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Sticky */}
        <div
          className={info.cssClass}
          style={{
            padding: isMobile ? "16px" : "20px",
            color: "white",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{ fontSize: "12px", opacity: 0.9, marginBottom: "6px" }}
              >
                {pedido.numero_pedido}
              </div>

              {/* FIX 2: Cliente editable */}
              {editandoCliente ? (
                <div
                  style={{
                    background: "rgba(255,255,255,0.2)",
                    borderRadius: "8px",
                    padding: "10px",
                    marginTop: "8px",
                  }}
                >
                  <input
                    type="text"
                    placeholder="Nombre"
                    value={clienteEditado.nombre}
                    onChange={(e) =>
                      setClienteEditado({
                        ...clienteEditado,
                        nombre: e.target.value,
                      })
                    }
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      border: "1px solid rgba(255,255,255,0.5)",
                      borderRadius: "6px",
                      marginBottom: "6px",
                      fontSize: "14px",
                      boxSizing: "border-box",
                      background: "white",
                    }}
                  />
                  <input
                    type="tel"
                    placeholder="Teléfono"
                    value={clienteEditado.telefono}
                    onChange={(e) =>
                      setClienteEditado({
                        ...clienteEditado,
                        telefono: e.target.value,
                      })
                    }
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      border: "1px solid rgba(255,255,255,0.5)",
                      borderRadius: "6px",
                      marginBottom: "6px",
                      fontSize: "14px",
                      boxSizing: "border-box",
                      background: "white",
                    }}
                  />
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr 1fr",
                      gap: "4px",
                      marginBottom: "8px",
                    }}
                  >
                    <input
                      type="number"
                      placeholder="C"
                      value={clienteEditado.cluster}
                      onChange={(e) =>
                        setClienteEditado({
                          ...clienteEditado,
                          cluster: e.target.value,
                        })
                      }
                      style={{
                        padding: "6px",
                        border: "1px solid rgba(255,255,255,0.5)",
                        borderRadius: "6px",
                        textAlign: "center",
                        fontSize: "14px",
                        boxSizing: "border-box",
                        background: "white",
                      }}
                    />
                    <input
                      type="number"
                      placeholder="P"
                      value={clienteEditado.poligono}
                      onChange={(e) =>
                        setClienteEditado({
                          ...clienteEditado,
                          poligono: e.target.value,
                        })
                      }
                      style={{
                        padding: "6px",
                        border: "1px solid rgba(255,255,255,0.5)",
                        borderRadius: "6px",
                        textAlign: "center",
                        fontSize: "14px",
                        boxSizing: "border-box",
                        background: "white",
                      }}
                    />
                    <input
                      type="number"
                      placeholder="#"
                      value={clienteEditado.casa}
                      onChange={(e) =>
                        setClienteEditado({
                          ...clienteEditado,
                          casa: e.target.value,
                        })
                      }
                      style={{
                        padding: "6px",
                        border: "1px solid rgba(255,255,255,0.5)",
                        borderRadius: "6px",
                        textAlign: "center",
                        fontSize: "14px",
                        boxSizing: "border-box",
                        background: "white",
                      }}
                    />
                  </div>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <button
                      onClick={() => setEditandoCliente(false)}
                      style={{
                        flex: 1,
                        padding: "8px",
                        background: "rgba(255,255,255,0.3)",
                        border: "none",
                        borderRadius: "6px",
                        color: "white",
                        fontWeight: "bold",
                        cursor: "pointer",
                        fontSize: "13px",
                      }}
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={guardarCliente}
                      style={{
                        flex: 1,
                        padding: "8px",
                        background: "white",
                        border: "none",
                        borderRadius: "6px",
                        color: "#667eea",
                        fontWeight: "bold",
                        cursor: "pointer",
                        fontSize: "13px",
                      }}
                    >
                      ✓ Guardar
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div
                    style={{
                      fontSize: isMobile ? "18px" : "22px",
                      fontWeight: "900",
                      marginBottom: "6px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    📍 C{pedido.cliente_cluster}-P{pedido.cliente_poligono}-#
                    {pedido.cliente_casa}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <h2
                      style={{
                        fontSize: isMobile ? "16px" : "20px",
                        fontWeight: "700",
                        margin: "0 0 8px 0",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        flex: 1,
                      }}
                    >
                      {pedido.cliente_nombre}
                    </h2>
                    <button
                      onClick={() => setEditandoCliente(true)}
                      style={{
                        background: "rgba(255,255,255,0.2)",
                        border: "none",
                        color: "white",
                        cursor: "pointer",
                        padding: "6px 10px",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: "bold",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <Edit2 size={14} />
                      Editar
                    </button>
                  </div>
                  <div style={{ fontSize: "12px" }}>
                    📞 {pedido.cliente_telefono}
                  </div>
                </>
              )}
            </div>
            <button
              onClick={onClose}
              style={{
                background: "none",
                border: "none",
                color: "white",
                cursor: "pointer",
                fontSize: "28px",
                flexShrink: 0,
                padding: "0",
                lineHeight: "1",
                marginLeft: "12px",
              }}
            >
              ×
            </button>
          </div>
        </div>

        {/* Contenido con scroll */}
        {loading ? (
          <div style={{ padding: "60px", textAlign: "center" }}>
            <Loader className="animate-spin" size={48} />
          </div>
        ) : (
          <div
            style={{
              padding: isMobile ? "16px" : "20px",
              overflowY: "auto",
              flex: 1,
              WebkitOverflowScrolling: "touch",
            }}
          >
            <h3
              style={{
                fontSize: "12px",
                fontWeight: "bold",
                color: "#666",
                marginBottom: "10px",
                textTransform: "uppercase",
              }}
            >
              PRODUCTOS
            </h3>
            {items.map((item) => (
              <div
                key={item.id}
                style={{
                  background: "#f7f7f7",
                  borderRadius: "10px",
                  padding: "12px",
                  marginBottom: "10px",
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "8px",
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: "bold",
                      fontSize: "14px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {item.producto_nombre}
                  </div>
                  <div style={{ fontSize: "12px", color: "#666" }}>
                    ${parseFloat(item.precio_unitario).toFixed(2)} ×{" "}
                    {item.cantidad}
                  </div>
                </div>
                <div
                  style={{ fontSize: "16px", fontWeight: "900", flexShrink: 0 }}
                >
                  ${parseFloat(item.subtotal).toFixed(2)}
                </div>
              </div>
            ))}

            <div
              className="bg-gradient-main"
              style={{
                borderRadius: "16px",
                padding: "16px",
                color: "white",
                marginTop: "16px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  paddingBottom: "12px",
                  borderBottom: "1px solid rgba(255,255,255,0.3)",
                  marginBottom: "12px",
                }}
              >
                <span style={{ fontSize: "14px" }}>Subtotal</span>
                <span style={{ fontSize: "16px", fontWeight: "bold" }}>
                  ${parseFloat(pedido.subtotal).toFixed(2)}
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span style={{ fontSize: "18px", fontWeight: "900" }}>
                  TOTAL
                </span>
                <span style={{ fontSize: "28px", fontWeight: "900" }}>
                  ${parseFloat(pedido.total).toFixed(2)}
                </span>
              </div>
            </div>

            {pedido.es_credito && (
              <div
                className="bg-gradient-orange"
                style={{
                  borderRadius: "16px",
                  padding: "16px",
                  color: "white",
                  marginTop: "12px",
                }}
              >
                <div
                  style={{
                    fontSize: "11px",
                    fontWeight: "bold",
                    marginBottom: "10px",
                  }}
                >
                  💳 A CRÉDITO
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "12px",
                    marginBottom: "12px",
                  }}
                >
                  <div>
                    <div style={{ fontSize: "11px", opacity: 0.8 }}>Pagado</div>
                    <div style={{ fontSize: "20px", fontWeight: "900" }}>
                      ${parseFloat(pedido.monto_pagado).toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: "11px", opacity: 0.8 }}>
                      Pendiente
                    </div>
                    <div style={{ fontSize: "20px", fontWeight: "900" }}>
                      ${parseFloat(pedido.saldo_pendiente).toFixed(2)}
                    </div>
                  </div>
                </div>

                {!pedido.pagado_completamente && (
                  <>
                    {mostrarPago ? (
                      <div
                        style={{
                          background: "white",
                          borderRadius: "12px",
                          padding: "12px",
                        }}
                      >
                        <input
                          type="number"
                          placeholder="Monto"
                          value={montoPago}
                          onChange={(e) => setMontoPago(e.target.value)}
                          style={{
                            width: "100%",
                            padding: "10px",
                            border: "2px solid #ddd",
                            borderRadius: "10px",
                            marginBottom: "10px",
                            fontSize: "14px",
                          }}
                        />
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button
                            onClick={() => setMostrarPago(false)}
                            style={{
                              flex: 1,
                              padding: "10px",
                              background: "#ddd",
                              border: "none",
                              borderRadius: "10px",
                              fontWeight: "bold",
                              cursor: "pointer",
                              fontSize: "14px",
                            }}
                          >
                            Cancelar
                          </button>
                          <button
                            onClick={registrarPago}
                            className="bg-gradient-green"
                            style={{
                              flex: 1,
                              padding: "10px",
                              color: "white",
                              border: "none",
                              borderRadius: "10px",
                              fontWeight: "bold",
                              cursor: "pointer",
                              fontSize: "14px",
                            }}
                          >
                            Confirmar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setMostrarPago(true)}
                        style={{
                          width: "100%",
                          background: "rgba(255,255,255,0.3)",
                          border: "none",
                          borderRadius: "12px",
                          padding: "12px",
                          color: "white",
                          fontWeight: "bold",
                          cursor: "pointer",
                          fontSize: "14px",
                        }}
                      >
                        + Registrar Pago
                      </button>
                    )}
                  </>
                )}
              </div>
            )}

            {pedido.estado === "entregado" &&
              (!pedido.es_credito || pedido.pagado_completamente) && (
                <button
                  onClick={completar}
                  className="bg-gradient-green"
                  style={{
                    width: "100%",
                    color: "white",
                    padding: "16px",
                    borderRadius: "12px",
                    border: "none",
                    fontSize: "16px",
                    fontWeight: "900",
                    cursor: "pointer",
                    marginTop: "16px",
                  }}
                >
                  ✓ COMPLETAR PEDIDO
                </button>
              )}

            {pedido.estado === "pendiente" && (
              <button
                onClick={onEditar}
                className="bg-gradient-blue"
                style={{
                  width: "100%",
                  color: "white",
                  padding: "16px",
                  borderRadius: "12px",
                  border: "none",
                  fontSize: "16px",
                  fontWeight: "900",
                  cursor: "pointer",
                  marginTop: "16px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                }}
              >
                ✏️ EDITAR PEDIDO
              </button>
            )}

            {isMobile && <div style={{ height: "20px" }} />}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================
// MODAL CREAR PEDIDO
// ============================================
function ModalCrear({ onClose, onCrear }) {
  const [cliente, setCliente] = useState(null);
  const [items, setItems] = useState([]);
  const [repartidores, setRepartidores] = useState([]);
  const [repartidorId, setRepartidorId] = useState("");
  const [esCredito, setEsCredito] = useState(false);
  const [diasCredito, setDiasCredito] = useState(3);
  const [notas, setNotas] = useState("");
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  useEffect(() => {
    cargarRepartidores();
  }, []);

  const cargarRepartidores = async () => {
    const { data } = await supabase
      .from("repartidores")
      .select("*")
      .eq("activo", true);
    setRepartidores(data || []);
  };

  const agregarProducto = (p) => {
    const existe = items.find((i) => i.producto_id === p.id);
    if (existe) {
      setItems(
        items.map((i) =>
          i.producto_id === p.id ? { ...i, cantidad: i.cantidad + 1 } : i
        )
      );
    } else {
      setItems([
        ...items,
        {
          producto_id: p.id,
          producto_nombre: p.nombre,
          producto_sku: p.sku,
          cantidad: 1,
          precio_unitario: parseFloat(p.precio_venta),
          costo_unitario: parseFloat(p.precio_costo || 0),
          stock_disponible: p.stock_disponible,
        },
      ]);
    }
  };

  const actualizarCantidad = (id, cantidad) => {
    if (cantidad <= 0) {
      setItems(items.filter((i) => i.producto_id !== id));
    } else {
      setItems(
        items.map((i) => (i.producto_id === id ? { ...i, cantidad } : i))
      );
    }
  };

  const calcularTotal = () =>
    items.reduce((sum, i) => sum + i.precio_unitario * i.cantidad, 0);

  const crear = async () => {
    if (!cliente || items.length === 0) {
      alert("Falta cliente o productos");
      return;
    }

    const subtotal = calcularTotal();
    const costoTotal = items.reduce(
      (sum, i) => sum + i.costo_unitario * i.cantidad,
      0
    );

    const { data: pedidoData, error: pedidoError } = await supabase
      .from("pedidos")
      .insert([
        {
          // ← NOTA: Agrega [
          cliente_id: cliente.id,
          cliente_nombre: cliente.nombre,
          cliente_telefono: cliente.telefono,
          cliente_cluster: cliente.cluster,
          cliente_poligono: cliente.poligono,
          cliente_casa: cliente.casa,
          repartidor_id: repartidorId || null,
          subtotal,
          total: subtotal,
          costo_total: costoTotal,
          ganancia: subtotal - costoTotal,
          metodo_pago: esCredito ? "credito" : "efectivo",
          es_credito: esCredito,
          fecha_limite_pago: esCredito
            ? new Date(Date.now() + diasCredito * 86400000)
                .toISOString()
                .split("T")[0]
            : null,
          saldo_pendiente: esCredito ? subtotal : 0,
          notas,
        },
      ]) // ← NOTA: Agrega ]
      .select(); // ← NOTA: QUITA .single()

    // AGREGAR ESTAS LÍNEAS NUEVAS:
    if (pedidoError) {
      console.error("Error:", pedidoError);
      alert("Error al crear pedido: " + pedidoError.message);
      return;
    }

    if (!pedidoData || pedidoData.length === 0) {
      alert("Error: No se pudo crear el pedido");
      return;
    }

    const pedido = pedidoData[0]; // ← NUEVA LÍNEA IMPORTANTE

    await supabase.from("pedido_items").insert(
      items.map((i) => ({
        pedido_id: pedido.id,
        producto_id: i.producto_id,
        producto_nombre: i.producto_nombre,
        producto_sku: i.producto_sku,
        cantidad: i.cantidad,
        precio_unitario: i.precio_unitario,
        costo_unitario: i.costo_unitario,
        subtotal: i.precio_unitario * i.cantidad,
        ganancia: (i.precio_unitario - i.costo_unitario) * i.cantidad,
      }))
    );

    await supabase.from("inventario_reservado").insert(
      items.map((i) => ({
        pedido_id: pedido.id,
        producto_id: i.producto_id,
        cantidad: i.cantidad,
      }))
    );

    onCrear();
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.8)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: "10px",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "white",
          borderRadius: "16px",
          maxWidth: "600px",
          width: "100%",
          maxHeight: "90vh",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="bg-gradient-main"
          style={{ padding: "10px 12px", color: "white", flexShrink: 0 }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <h2 style={{ fontSize: "18px", fontWeight: "900", margin: 0 }}>
              Nuevo Pedido
            </h2>
            <button
              onClick={onClose}
              style={{
                background: "none",
                border: "none",
                color: "white",
                cursor: "pointer",
                fontSize: "24px",
                padding: "0",
                lineHeight: "1",
              }}
            >
              ×
            </button>
          </div>
        </div>

        <div
          style={{
            padding: "10px",
            overflowY: "auto",
            flex: 1,
            WebkitOverflowScrolling: "touch",
          }}
        >
          <BuscadorCliente onSelect={setCliente} selected={cliente} />
          <div style={{ marginTop: "8px" }}>
            <BuscadorProducto onAgregar={agregarProducto} />
          </div>

          {items.length > 0 && (
            <div style={{ marginTop: "8px" }}>
              {items.map((i) => (
                <div
                  key={i.producto_id}
                  style={{
                    background: "#f7f7f7",
                    borderRadius: "8px",
                    padding: "8px",
                    marginBottom: "6px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "6px",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: "bold",
                        fontSize: "12px",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {i.producto_nombre}
                    </div>
                    <div style={{ fontSize: "10px", color: "#666" }}>
                      ${i.precio_unitario.toFixed(2)}
                    </div>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      flexShrink: 0,
                    }}
                  >
                    <input
                      type="number"
                      value={i.cantidad}
                      onChange={(e) =>
                        actualizarCantidad(
                          i.producto_id,
                          parseInt(e.target.value)
                        )
                      }
                      style={{
                        width: "40px",
                        padding: "4px 2px",
                        border: "1px solid #ddd",
                        borderRadius: "6px",
                        textAlign: "center",
                        fontSize: "12px",
                      }}
                    />
                    <div
                      style={{
                        fontWeight: "900",
                        width: "50px",
                        textAlign: "right",
                        fontSize: "12px",
                      }}
                    >
                      ${(i.precio_unitario * i.cantidad).toFixed(2)}
                    </div>
                    <button
                      onClick={() => actualizarCantidad(i.producto_id, 0)}
                      style={{
                        background: "none",
                        border: "none",
                        color: "#ef4444",
                        cursor: "pointer",
                        padding: "0",
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <select
            value={repartidorId}
            onChange={(e) => setRepartidorId(e.target.value)}
            style={{
              width: "100%",
              padding: "8px",
              border: "1px solid #ddd",
              borderRadius: "8px",
              marginTop: "8px",
              fontSize: "12px",
              boxSizing: "border-box",
            }}
          >
            <option value="">Repartidor...</option>
            {repartidores.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nombre}
              </option>
            ))}
          </select>

          <div
            style={{
              marginTop: "8px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "12px",
            }}
          >
            <input
              type="checkbox"
              checked={esCredito}
              onChange={(e) => setEsCredito(e.target.checked)}
              style={{ width: "16px", height: "16px" }}
            />
            <span style={{ fontWeight: "bold" }}>Crédito</span>
            {esCredito && (
              <input
                type="number"
                value={diasCredito}
                onChange={(e) => setDiasCredito(parseInt(e.target.value))}
                placeholder="Días"
                style={{
                  width: "55px",
                  padding: "4px",
                  border: "1px solid #ddd",
                  borderRadius: "6px",
                  fontSize: "12px",
                  boxSizing: "border-box",
                }}
              />
            )}
          </div>

          <textarea
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder="Notas..."
            rows="2"
            style={{
              width: "100%",
              padding: "8px",
              border: "1px solid #ddd",
              borderRadius: "8px",
              marginTop: "8px",
              fontSize: "12px",
              resize: "none",
              boxSizing: "border-box",
            }}
          />

          <div
            className="bg-gradient-main"
            style={{
              borderRadius: "12px",
              padding: "10px",
              color: "white",
              marginTop: "8px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: "14px", fontWeight: "900" }}>TOTAL</span>
              <span style={{ fontSize: "24px", fontWeight: "900" }}>
                ${calcularTotal().toFixed(2)}
              </span>
            </div>
          </div>

          <button
            onClick={crear}
            disabled={!cliente || items.length === 0}
            className="bg-gradient-green"
            style={{
              width: "100%",
              color: "white",
              padding: "12px",
              borderRadius: "10px",
              border: "none",
              fontSize: "14px",
              fontWeight: "900",
              cursor: "pointer",
              marginTop: "8px",
              opacity: !cliente || items.length === 0 ? 0.5 : 1,
            }}
          >
            CREAR PEDIDO
          </button>

          <div style={{ height: "10px" }} />
        </div>
      </div>
    </div>
  );
}

// ============================================
// MODAL EDITAR PEDIDO
// ============================================
function ModalEditar({ pedido, onClose, onActualizar }) {
  const [items, setItems] = useState([]);
  const [repartidores, setRepartidores] = useState([]);
  const [repartidorId, setRepartidorId] = useState(pedido.repartidor_id || "");
  const [notas, setNotas] = useState(pedido.notas || "");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    const { data: itemsData } = await supabase
      .from("pedido_items")
      .select("*")
      .eq("pedido_id", pedido.id);

    const itemsEditables = (itemsData || []).map((item) => ({
      producto_id: item.producto_id,
      producto_nombre: item.producto_nombre,
      producto_sku: item.producto_sku,
      cantidad: item.cantidad,
      precio_unitario: parseFloat(item.precio_unitario),
      costo_unitario: parseFloat(item.costo_unitario),
      stock_disponible: 999,
    }));

    setItems(itemsEditables);

    const { data: repartData } = await supabase
      .from("repartidores")
      .select("*")
      .eq("activo", true);
    setRepartidores(repartData || []);

    setLoading(false);
  };

  const agregarProducto = (p) => {
    const existe = items.find((i) => i.producto_id === p.id);
    if (existe) {
      setItems(
        items.map((i) =>
          i.producto_id === p.id ? { ...i, cantidad: i.cantidad + 1 } : i
        )
      );
    } else {
      setItems([
        ...items,
        {
          producto_id: p.id,
          producto_nombre: p.nombre,
          producto_sku: p.sku,
          cantidad: 1,
          precio_unitario: parseFloat(p.precio_venta),
          costo_unitario: parseFloat(p.precio_costo || 0),
          stock_disponible: p.stock_disponible,
        },
      ]);
    }
  };

  const actualizarCantidad = (id, cantidad) => {
    if (cantidad <= 0) {
      setItems(items.filter((i) => i.producto_id !== id));
    } else {
      setItems(
        items.map((i) => (i.producto_id === id ? { ...i, cantidad } : i))
      );
    }
  };

  const calcularTotal = () =>
    items.reduce((sum, i) => sum + i.precio_unitario * i.cantidad, 0);

  const guardar = async () => {
    if (items.length === 0) {
      alert("Debe haber al menos un producto");
      return;
    }

    const subtotal = calcularTotal();
    const costoTotal = items.reduce(
      (sum, i) => sum + i.costo_unitario * i.cantidad,
      0
    );

    await supabase
      .from("pedidos")
      .update({
        repartidor_id: repartidorId || null,
        subtotal,
        total: subtotal,
        costo_total: costoTotal,
        ganancia: subtotal - costoTotal,
        saldo_pendiente: pedido.es_credito ? subtotal : 0,
        notas,
      })
      .eq("id", pedido.id);

    await supabase.from("pedido_items").delete().eq("pedido_id", pedido.id);

    await supabase.from("pedido_items").insert(
      items.map((i) => ({
        pedido_id: pedido.id,
        producto_id: i.producto_id,
        producto_nombre: i.producto_nombre,
        producto_sku: i.producto_sku,
        cantidad: i.cantidad,
        precio_unitario: i.precio_unitario,
        costo_unitario: i.costo_unitario,
        subtotal: i.precio_unitario * i.cantidad,
        ganancia: (i.precio_unitario - i.costo_unitario) * i.cantidad,
      }))
    );

    await supabase
      .from("inventario_reservado")
      .delete()
      .eq("pedido_id", pedido.id);
    await supabase.from("inventario_reservado").insert(
      items.map((i) => ({
        pedido_id: pedido.id,
        producto_id: i.producto_id,
        cantidad: i.cantidad,
      }))
    );

    alert("✅ Pedido actualizado");
    onActualizar();
  };

  if (loading) {
    return (
      <div
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.8)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
        }}
      >
        <Loader className="animate-spin" size={48} style={{ color: "white" }} />
      </div>
    );
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.8)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: "10px",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "white",
          borderRadius: "16px",
          maxWidth: "600px",
          width: "100%",
          maxHeight: "90vh",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="bg-gradient-blue"
          style={{ padding: "10px 12px", color: "white", flexShrink: 0 }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <h2 style={{ fontSize: "18px", fontWeight: "900", margin: 0 }}>
              ✏️ Editar Pedido
            </h2>
            <button
              onClick={onClose}
              style={{
                background: "none",
                border: "none",
                color: "white",
                cursor: "pointer",
                fontSize: "24px",
                padding: "0",
                lineHeight: "1",
              }}
            >
              ×
            </button>
          </div>
        </div>

        <div
          style={{
            padding: "10px",
            overflowY: "auto",
            flex: 1,
            WebkitOverflowScrolling: "touch",
          }}
        >
          <div
            className="bg-gradient-main"
            style={{
              borderRadius: "8px",
              padding: "8px",
              color: "white",
              marginBottom: "8px",
            }}
          >
            <div
              style={{
                fontSize: "14px",
                fontWeight: "900",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {pedido.cliente_nombre}
            </div>
            <div style={{ fontSize: "10px", opacity: 0.9 }}>
              📞 {pedido.cliente_telefono} • 📍 C{pedido.cliente_cluster}-P
              {pedido.cliente_poligono}-#{pedido.cliente_casa}
            </div>
          </div>

          <div style={{ marginBottom: "8px" }}>
            <BuscadorProducto onAgregar={agregarProducto} />
          </div>

          {items.length > 0 && (
            <div style={{ marginTop: "8px" }}>
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: "bold",
                  color: "#666",
                  marginBottom: "6px",
                  textTransform: "uppercase",
                }}
              >
                PRODUCTOS
              </div>
              {items.map((i) => (
                <div
                  key={i.producto_id}
                  style={{
                    background: "#f7f7f7",
                    borderRadius: "8px",
                    padding: "8px",
                    marginBottom: "6px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "6px",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: "bold",
                        fontSize: "12px",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {i.producto_nombre}
                    </div>
                    <div style={{ fontSize: "10px", color: "#666" }}>
                      ${i.precio_unitario.toFixed(2)}
                    </div>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      flexShrink: 0,
                    }}
                  >
                    <input
                      type="number"
                      value={i.cantidad}
                      onChange={(e) =>
                        actualizarCantidad(
                          i.producto_id,
                          parseInt(e.target.value)
                        )
                      }
                      style={{
                        width: "40px",
                        padding: "4px 2px",
                        border: "1px solid #ddd",
                        borderRadius: "6px",
                        textAlign: "center",
                        fontSize: "12px",
                      }}
                    />
                    <div
                      style={{
                        fontWeight: "900",
                        width: "50px",
                        textAlign: "right",
                        fontSize: "12px",
                      }}
                    >
                      ${(i.precio_unitario * i.cantidad).toFixed(2)}
                    </div>
                    <button
                      onClick={() => actualizarCantidad(i.producto_id, 0)}
                      style={{
                        background: "none",
                        border: "none",
                        color: "#ef4444",
                        cursor: "pointer",
                        padding: "0",
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <select
            value={repartidorId}
            onChange={(e) => setRepartidorId(e.target.value)}
            style={{
              width: "100%",
              padding: "8px",
              border: "1px solid #ddd",
              borderRadius: "8px",
              marginTop: "8px",
              fontSize: "12px",
              boxSizing: "border-box",
            }}
          >
            <option value="">Repartidor...</option>
            {repartidores.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nombre}
              </option>
            ))}
          </select>

          <textarea
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder="Notas..."
            rows="2"
            style={{
              width: "100%",
              padding: "8px",
              border: "1px solid #ddd",
              borderRadius: "8px",
              marginTop: "8px",
              fontSize: "12px",
              resize: "none",
              boxSizing: "border-box",
            }}
          />

          <div
            className="bg-gradient-main"
            style={{
              borderRadius: "12px",
              padding: "10px",
              color: "white",
              marginTop: "8px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: "14px", fontWeight: "900" }}>TOTAL</span>
              <span style={{ fontSize: "24px", fontWeight: "900" }}>
                ${calcularTotal().toFixed(2)}
              </span>
            </div>
          </div>

          <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
            <button
              onClick={onClose}
              style={{
                flex: 1,
                padding: "12px",
                background: "#e5e7eb",
                border: "none",
                borderRadius: "10px",
                fontWeight: "900",
                cursor: "pointer",
                fontSize: "14px",
              }}
            >
              Cancelar
            </button>
            <button
              onClick={guardar}
              disabled={items.length === 0}
              className="bg-gradient-green"
              style={{
                flex: 1,
                padding: "12px",
                color: "white",
                border: "none",
                borderRadius: "10px",
                fontWeight: "900",
                cursor: "pointer",
                fontSize: "14px",
                opacity: items.length === 0 ? 0.5 : 1,
              }}
            >
              💾 GUARDAR
            </button>
          </div>

          <div style={{ height: "10px" }} />
        </div>
      </div>
    </div>
  );
}

// ============================================
// BUSCADOR CLIENTE
// ============================================
function BuscadorCliente({ onSelect, selected }) {
  const [busqueda, setBusqueda] = useState("");
  const [resultados, setResultados] = useState([]);
  const [nuevoCliente, setNuevoCliente] = useState({
    nombre: "",
    telefono: "",
    cluster: "",
    poligono: "",
    casa: "",
  });
  const [mostrarForm, setMostrarForm] = useState(false);

  useEffect(() => {
    if (busqueda.length >= 2) buscarClientes();
  }, [busqueda]);

  const buscarClientes = async () => {
    // FIX 3: Búsqueda inteligente por dirección
    const esDireccion =
      /\d+[-\/]\d+/.test(busqueda) || /[cpCP#]\s*\d+/.test(busqueda);

    if (esDireccion) {
      const numeros = busqueda.match(/\d+/g);

      if (numeros && numeros.length >= 2) {
        const [num1, num2, num3] = numeros.map((n) => parseInt(n));

        let query = supabase.from("clientes").select("*").eq("activo", true);

        if (num3) {
          // Formato completo: C3-P14-#1
          query = query
            .eq("cluster", num1)
            .eq("poligono", num2)
            .eq("casa", num3);
        } else {
          // Formato parcial: Pol 14/1
          query = query.eq("poligono", num1).eq("casa", num2);
        }

        const { data } = await query.limit(5);
        setResultados(data || []);
      } else if (numeros && numeros.length === 1) {
        const num = parseInt(numeros[0]);
        const { data } = await supabase
          .from("clientes")
          .select("*")
          .or(`cluster.eq.${num},poligono.eq.${num},casa.eq.${num}`)
          .eq("activo", true)
          .limit(5);
        setResultados(data || []);
      }
    } else {
      // Búsqueda normal por nombre o teléfono
      const { data } = await supabase
        .from("clientes")
        .select("*")
        .or(`nombre.ilike.%${busqueda}%,telefono.ilike.%${busqueda}%`)
        .eq("activo", true)
        .limit(5);
      setResultados(data || []);
    }
  };

  const guardarNuevo = async () => {
    if (!nuevoCliente.nombre || !nuevoCliente.telefono) {
      alert("Nombre y teléfono obligatorios");
      return;
    }
    const { data } = await supabase
      .from("clientes")
      .insert({
        nombre: nuevoCliente.nombre,
        telefono: nuevoCliente.telefono,
        cluster: parseInt(nuevoCliente.cluster) || 0,
        poligono: parseInt(nuevoCliente.poligono) || 0,
        casa: parseInt(nuevoCliente.casa) || 0,
      })
      .select()
      .single();
    alert("✅ Cliente guardado");
    onSelect(data);
    setMostrarForm(false);
  };

  if (mostrarForm) {
    return (
      <div
        style={{
          background: "#f9fafb",
          borderRadius: "8px",
          padding: "8px",
          border: "1px solid #e5e7eb",
        }}
      >
        <h3
          style={{
            fontSize: "12px",
            fontWeight: "900",
            marginBottom: "6px",
            color: "#374151",
          }}
        >
          ➕ Nuevo
        </h3>
        <input
          type="text"
          placeholder="Nombre"
          value={nuevoCliente.nombre}
          onChange={(e) =>
            setNuevoCliente({ ...nuevoCliente, nombre: e.target.value })
          }
          style={{
            width: "100%",
            padding: "6px 8px",
            border: "1px solid #ddd",
            borderRadius: "6px",
            marginBottom: "6px",
            fontSize: "12px",
            boxSizing: "border-box",
          }}
        />
        <input
          type="tel"
          placeholder="Teléfono"
          value={nuevoCliente.telefono}
          onChange={(e) =>
            setNuevoCliente({ ...nuevoCliente, telefono: e.target.value })
          }
          style={{
            width: "100%",
            padding: "6px 8px",
            border: "1px solid #ddd",
            borderRadius: "6px",
            marginBottom: "6px",
            fontSize: "12px",
            boxSizing: "border-box",
          }}
        />
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: "4px",
            marginBottom: "6px",
          }}
        >
          <input
            type="number"
            placeholder="C"
            value={nuevoCliente.cluster}
            onChange={(e) =>
              setNuevoCliente({ ...nuevoCliente, cluster: e.target.value })
            }
            style={{
              padding: "6px",
              border: "1px solid #ddd",
              borderRadius: "6px",
              textAlign: "center",
              fontSize: "12px",
              boxSizing: "border-box",
            }}
          />
          <input
            type="number"
            placeholder="P"
            value={nuevoCliente.poligono}
            onChange={(e) =>
              setNuevoCliente({ ...nuevoCliente, poligono: e.target.value })
            }
            style={{
              padding: "6px",
              border: "1px solid #ddd",
              borderRadius: "6px",
              textAlign: "center",
              fontSize: "12px",
              boxSizing: "border-box",
            }}
          />
          <input
            type="number"
            placeholder="#"
            value={nuevoCliente.casa}
            onChange={(e) =>
              setNuevoCliente({ ...nuevoCliente, casa: e.target.value })
            }
            style={{
              padding: "6px",
              border: "1px solid #ddd",
              borderRadius: "6px",
              textAlign: "center",
              fontSize: "12px",
              boxSizing: "border-box",
            }}
          />
        </div>
        <div style={{ display: "flex", gap: "4px" }}>
          <button
            onClick={() => setMostrarForm(false)}
            style={{
              flex: 1,
              padding: "8px",
              background: "#e5e7eb",
              border: "none",
              borderRadius: "6px",
              fontWeight: "bold",
              cursor: "pointer",
              fontSize: "12px",
            }}
          >
            ✕
          </button>
          <button
            onClick={guardarNuevo}
            className="bg-gradient-main"
            style={{
              flex: 1,
              padding: "8px",
              color: "white",
              border: "none",
              borderRadius: "6px",
              fontWeight: "bold",
              cursor: "pointer",
              fontSize: "12px",
            }}
          >
            ✓
          </button>
        </div>
      </div>
    );
  }

  if (selected) {
    return (
      <div
        className="bg-gradient-main"
        style={{ borderRadius: "8px", padding: "8px", color: "white" }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "8px",
          }}
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: "14px",
                fontWeight: "900",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {selected.nombre}
            </div>
            <div style={{ fontSize: "10px", opacity: 0.9 }}>
              📞 {selected.telefono} • 📍 C{selected.cluster}-P
              {selected.poligono}-#{selected.casa}
            </div>
          </div>
          <button
            onClick={() => onSelect(null)}
            style={{
              background: "rgba(255,255,255,0.2)",
              border: "none",
              color: "white",
              cursor: "pointer",
              fontSize: "18px",
              flexShrink: 0,
              padding: "0 6px",
              lineHeight: "1",
              borderRadius: "4px",
            }}
          >
            ×
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <input
        type="text"
        placeholder="🔍 Cliente..."
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        style={{
          width: "100%",
          padding: "8px 10px",
          border: "1px solid #ddd",
          borderRadius: "8px",
          fontSize: "12px",
          marginBottom: "6px",
          boxSizing: "border-box",
        }}
      />
      {resultados.length > 0 && (
        <div
          style={{
            background: "white",
            border: "1px solid #ddd",
            borderRadius: "8px",
            overflow: "hidden",
            marginBottom: "6px",
            maxHeight: "120px",
            overflowY: "auto",
          }}
        >
          {resultados.map((c) => (
            <button
              key={c.id}
              onClick={() => onSelect(c)}
              style={{
                width: "100%",
                textAlign: "left",
                padding: "8px",
                border: "none",
                borderBottom: "1px solid #eee",
                background: "white",
                cursor: "pointer",
                fontSize: "12px",
                boxSizing: "border-box",
              }}
            >
              <div
                style={{
                  fontWeight: "bold",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {c.nombre}
              </div>
              <div
                style={{
                  fontSize: "10px",
                  color: "#666",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {c.telefono} • C{c.cluster}-P{c.poligono}-#{c.casa}
              </div>
            </button>
          ))}
        </div>
      )}
      <button
        onClick={() => setMostrarForm(true)}
        className="bg-gradient-green"
        style={{
          width: "100%",
          color: "white",
          padding: "8px",
          borderRadius: "8px",
          border: "none",
          fontWeight: "bold",
          fontSize: "12px",
          cursor: "pointer",
          boxSizing: "border-box",
        }}
      >
        + Cliente
      </button>
    </div>
  );
}

// ============================================
// BUSCADOR PRODUCTO
// ============================================
function BuscadorProducto({ onAgregar }) {
  const [busqueda, setBusqueda] = useState("");
  const [resultados, setResultados] = useState([]);

  useEffect(() => {
    if (busqueda.length >= 2) buscarProductos();
  }, [busqueda]);

  const buscarProductos = async () => {
    const { data } = await supabase
      .from("productos")
      .select("*")
      .or(`nombre.ilike.%${busqueda}%,sku.ilike.%${busqueda}%`)
      .eq("activo", true)
      .limit(5);
    const conStock = await Promise.all(
      (data || []).map(async (p) => {
        const { data: stock } = await supabase.rpc("stock_disponible", {
          p_producto_id: p.id,
        });
        return { ...p, stock_disponible: stock || 0 };
      })
    );
    setResultados(conStock);
  };

  const seleccionar = (p) => {
    if (p.stock_disponible <= 0) {
      alert("Sin stock");
      return;
    }
    onAgregar(p);
    setBusqueda("");
    setResultados([]);
  };

  return (
    <div>
      <input
        type="text"
        placeholder="🔍 Producto..."
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        style={{
          width: "100%",
          padding: "8px 10px",
          border: "1px solid #ddd",
          borderRadius: "8px",
          fontSize: "12px",
          marginBottom: "6px",
          boxSizing: "border-box",
        }}
      />
      {resultados.length > 0 && (
        <div
          style={{
            background: "white",
            border: "1px solid #ddd",
            borderRadius: "8px",
            overflow: "hidden",
            maxHeight: "120px",
            overflowY: "auto",
          }}
        >
          {resultados.map((p) => (
            <button
              key={p.id}
              onClick={() => seleccionar(p)}
              disabled={p.stock_disponible <= 0}
              style={{
                width: "100%",
                textAlign: "left",
                padding: "8px",
                border: "none",
                borderBottom: "1px solid #eee",
                background: p.stock_disponible > 0 ? "white" : "#f5f5f5",
                cursor: p.stock_disponible > 0 ? "pointer" : "not-allowed",
                opacity: p.stock_disponible > 0 ? 1 : 0.5,
                fontSize: "12px",
                boxSizing: "border-box",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: "bold",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {p.nombre}
                  </div>
                  <div style={{ fontSize: "10px", color: "#666" }}>
                    ${parseFloat(p.precio_venta).toFixed(2)}
                  </div>
                </div>
                <div
                  style={{
                    fontWeight: "bold",
                    color: p.stock_disponible > 0 ? "#22c55e" : "#ef4444",
                    fontSize: "10px",
                    flexShrink: 0,
                  }}
                >
                  {p.stock_disponible > 0 ? `${p.stock_disponible}` : "Sin"}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
// ============================================
// MODAL ENTREGAS DEL DÍA - NUEVO
// ============================================
function ModalEntregasDelDia({ pedidos, onClose, onVerDetalle }) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 640);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const hoy = new Date().toDateString();
  const entregasHoy = pedidos.filter((p) => {
    const fechaPedido = new Date(p.created_at + "Z").toDateString();
    return (
      fechaPedido === hoy &&
      ["en_preparacion", "en_camino", "entregado"].includes(p.estado)
    );
  });

  const porRepartidor = entregasHoy.reduce((acc, p) => {
    const key = p.repartidor_id || "sin_asignar";
    if (!acc[key]) acc[key] = [];
    acc[key].push(p);
    return acc;
  }, {});

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.8)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: isMobile ? "0" : "20px",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "white",
          borderRadius: isMobile ? "0" : "24px",
          maxWidth: "900px",
          width: "100%",
          maxHeight: isMobile ? "100vh" : "90vh",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="bg-gradient-purple"
          style={{
            padding: isMobile ? "16px" : "24px",
            color: "white",
            flexShrink: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div>
              <h2
                style={{
                  fontSize: isMobile ? "20px" : "28px",
                  fontWeight: "900",
                  margin: "0 0 4px 0",
                }}
              >
                🚚 Entregas del Día
              </h2>
              <div style={{ fontSize: "14px", opacity: 0.9 }}>
                {new Date().toLocaleDateString("es-SV", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </div>
            </div>
            <button
              onClick={onClose}
              style={{
                background: "rgba(255,255,255,0.2)",
                border: "none",
                color: "white",
                cursor: "pointer",
                fontSize: "28px",
                padding: "0 10px",
                borderRadius: "8px",
              }}
            >
              ×
            </button>
          </div>
        </div>

        <div
          style={{
            padding: isMobile ? "16px" : "24px",
            overflowY: "auto",
            flex: 1,
          }}
        >
          {entregasHoy.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "60px 20px",
                color: "#666",
              }}
            >
              <Truck
                size={64}
                style={{ margin: "0 auto 16px", opacity: 0.3 }}
              />
              <div style={{ fontSize: "18px", fontWeight: "bold" }}>
                No hay entregas programadas para hoy
              </div>
            </div>
          ) : (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: isMobile ? "1fr" : "repeat(3, 1fr)",
                  gap: "12px",
                  marginBottom: "24px",
                }}
              >
                <div
                  style={{
                    background: "#fff3cd",
                    borderRadius: "12px",
                    padding: "16px",
                    textAlign: "center",
                  }}
                >
                  <div
                    style={{
                      fontSize: "12px",
                      color: "#856404",
                      fontWeight: "bold",
                    }}
                  >
                    EN PREPARACIÓN
                  </div>
                  <div
                    style={{
                      fontSize: "32px",
                      fontWeight: "900",
                      color: "#f97316",
                    }}
                  >
                    {
                      entregasHoy.filter((p) => p.estado === "en_preparacion")
                        .length
                    }
                  </div>
                </div>
                <div
                  style={{
                    background: "#e0e7ff",
                    borderRadius: "12px",
                    padding: "16px",
                    textAlign: "center",
                  }}
                >
                  <div
                    style={{
                      fontSize: "12px",
                      color: "#4338ca",
                      fontWeight: "bold",
                    }}
                  >
                    EN RUTA
                  </div>
                  <div
                    style={{
                      fontSize: "32px",
                      fontWeight: "900",
                      color: "#6366f1",
                    }}
                  >
                    {entregasHoy.filter((p) => p.estado === "en_camino").length}
                  </div>
                </div>
                <div
                  style={{
                    background: "#dcfce7",
                    borderRadius: "12px",
                    padding: "16px",
                    textAlign: "center",
                  }}
                >
                  <div
                    style={{
                      fontSize: "12px",
                      color: "#166534",
                      fontWeight: "bold",
                    }}
                  >
                    ENTREGADOS
                  </div>
                  <div
                    style={{
                      fontSize: "32px",
                      fontWeight: "900",
                      color: "#22c55e",
                    }}
                  >
                    {entregasHoy.filter((p) => p.estado === "entregado").length}
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                }}
              >
                {Object.entries(porRepartidor).map(
                  ([repartidorId, pedidosRep]) => (
                    <div
                      key={repartidorId}
                      style={{
                        background: "#f9fafb",
                        borderRadius: "16px",
                        padding: "16px",
                        border: "2px solid #e5e7eb",
                      }}
                    >
                      <div
                        style={{
                          fontSize: "14px",
                          fontWeight: "900",
                          color: "#374151",
                          marginBottom: "12px",
                        }}
                      >
                        {repartidorId === "sin_asignar"
                          ? "🚚 Sin Asignar"
                          : "🚚 Repartidor"}{" "}
                        ({pedidosRep.length})
                      </div>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "8px",
                        }}
                      >
                        {pedidosRep.map((pedido) => (
                          <div
                            key={pedido.id}
                            onClick={() => onVerDetalle(pedido)}
                            style={{
                              background: "white",
                              borderRadius: "12px",
                              padding: "12px",
                              cursor: "pointer",
                              border: "1px solid #e5e7eb",
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                              }}
                            >
                              <div style={{ flex: 1 }}>
                                <div
                                  style={{
                                    fontSize: "14px",
                                    fontWeight: "900",
                                    marginBottom: "4px",
                                  }}
                                >
                                  📍 C{pedido.cliente_cluster}-P
                                  {pedido.cliente_poligono}-#
                                  {pedido.cliente_casa}
                                </div>
                                <div
                                  style={{ fontSize: "13px", color: "#6b7280" }}
                                >
                                  {pedido.cliente_nombre}
                                </div>
                              </div>
                              <div style={{ textAlign: "right" }}>
                                <div
                                  style={{
                                    fontSize: "18px",
                                    fontWeight: "900",
                                  }}
                                >
                                  ${parseFloat(pedido.total).toFixed(2)}
                                </div>
                                {pedido.es_credito && (
                                  <div
                                    style={{
                                      fontSize: "10px",
                                      color: "#f97316",
                                    }}
                                  >
                                    💳 Crédito
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
