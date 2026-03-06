import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
  Upload,
  Package,
  DollarSign,
  MapPin,
  Hash,
  Tag,
  Image as ImageIcon,
  Loader,
  AlertCircle,
  CheckCircle,
  Filter,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import "./styles.css";

const SUPABASE_URL = "https://neccjeabseeojytjhnjr.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5lY2NqZWFic2Vlb2p5dGpobmpyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE0NDIwNTQsImV4cCI6MjA4NzAxODA1NH0.42PE_FMwQEP4JWHeIik1v9cddKs_DqW1ue3Do7YvKFw";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ============================================
// REDIMENSIONAR IMAGEN
// ============================================
function resizeImage(file, maxWidth, maxHeight) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = height * (maxWidth / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = width * (maxHeight / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob((blob) => resolve(blob), "image/jpeg", 0.85);
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ============================================
// IMAGE UPLOADER
// ============================================
function ImageUploader({ onUpload, existingUrl, label }) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(existingUrl);
  const [error, setError] = useState(null);

  useEffect(() => {
    setPreview(existingUrl);
  }, [existingUrl]);

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setError("Por favor selecciona una imagen JPG, PNG o WebP");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("La imagen debe ser menor a 5MB");
      return;
    }

    setError(null);
    setUploading(true);

    try {
      const isThumb = label.includes("Thumbnail");
      const maxSize = isThumb ? 300 : 800;

      const resizedBlob = await resizeImage(file, maxSize, maxSize);

      const timestamp = Date.now();
      const random = Math.random().toString(36).substring(7);
      const fileName = `${timestamp}_${random}.jpg`;
      const filePath = isThumb ? `thumbs/${fileName}` : `full/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("productos-imagenes")
        .upload(filePath, resizedBlob, {
          contentType: "image/jpeg",
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from("productos-imagenes").getPublicUrl(filePath);

      setPreview(publicUrl);
      onUpload(publicUrl);
    } catch (err) {
      console.error("Error subiendo imagen:", err);
      setError(err.message || "Error al subir la imagen");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label
        style={{
          fontSize: "13px",
          color: "#6b7280",
          marginBottom: "8px",
          display: "block",
          fontWeight: "700",
        }}
      >
        {label}
      </label>

      <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
        <div style={{ flexShrink: 0 }}>
          {preview ? (
            <img
              src={preview}
              alt="Preview"
              style={{
                width: "80px",
                height: "80px",
                objectFit: "cover",
                borderRadius: "12px",
                border: "2px solid #e5e7eb",
              }}
              onError={(e) => {
                e.target.style.display = "none";
                setPreview(null);
              }}
            />
          ) : (
            <div
              style={{
                width: "80px",
                height: "80px",
                background: "#f3f4f6",
                borderRadius: "12px",
                border: "2px dashed #d1d5db",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ImageIcon size={24} style={{ color: "#9ca3af" }} />
            </div>
          )}
        </div>

        <div style={{ flex: 1 }}>
          <input
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            onChange={handleFileSelect}
            style={{ display: "none" }}
            id={`upload-${label}`}
            disabled={uploading}
          />
          <label
            htmlFor={`upload-${label}`}
            className="bg-gradient-main"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "12px 20px",
              borderRadius: "12px",
              fontWeight: "bold",
              cursor: uploading ? "not-allowed" : "pointer",
              color: "white",
              opacity: uploading ? 0.5 : 1,
            }}
          >
            {uploading ? (
              <>
                <Loader className="animate-spin" size={18} />
                Subiendo...
              </>
            ) : (
              <>
                <Upload size={18} />
                Seleccionar
              </>
            )}
          </label>
          <p style={{ fontSize: "11px", color: "#9ca3af", marginTop: "4px" }}>
            JPG, PNG o WebP • Máx. 5MB
          </p>
        </div>
      </div>

      {error && (
        <p style={{ fontSize: "11px", color: "#ef4444", marginTop: "8px" }}>
          {error}
        </p>
      )}
    </div>
  );
}

// ============================================
// MODAL PRODUCTO - RESPONSIVE Y MEJORADO
// ============================================
function ProductModal({
  producto,
  categorias,
  todosProductos,
  onClose,
  onSave,
}) {
  const [currentIndex, setCurrentIndex] = useState(
    producto ? todosProductos.findIndex((p) => p.id === producto.id) : -1
  );

  const [formData, setFormData] = useState(
    producto || {
      sku: "",
      nombre: "",
      categoria_id: "",
      stock_actual: 0,
      stock_minimo: 5,
      ubicacion: "",
      precio_venta: 0,
      precio_costo: 0,
      imagen_thumb: "",
      imagen_full: "",
      tags: [],
      activo: true,
    }
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [tagsInput, setTagsInput] = useState(
    producto?.tags ? producto.tags.join(", ") : ""
  );
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  useEffect(() => {
    if (currentIndex >= 0 && todosProductos[currentIndex]) {
      const prod = todosProductos[currentIndex];
      setFormData(prod);
      setTagsInput(prod.tags ? prod.tags.join(", ") : "");
    }
  }, [currentIndex, todosProductos]);

  const handleNavigate = (direction) => {
    const newIndex =
      direction === "prev"
        ? Math.max(0, currentIndex - 1)
        : Math.min(todosProductos.length - 1, currentIndex + 1);
    setCurrentIndex(newIndex);
  };

  const canNavigatePrev = currentIndex > 0;
  const canNavigateNext = currentIndex < todosProductos.length - 1;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const tagsArray = tagsInput
        .split(",")
        .map((tag) => tag.trim().toLowerCase())
        .filter((tag) => tag.length > 0);

      const dataToSave = {
        sku: formData.sku,
        nombre: formData.nombre,
        categoria_id: formData.categoria_id,
        stock_actual: parseInt(formData.stock_actual) || 0,
        stock_minimo: parseInt(formData.stock_minimo) || 5,
        ubicacion: formData.ubicacion,
        precio_venta: parseFloat(formData.precio_venta) || 0,
        precio_costo: parseFloat(formData.precio_costo) || 0,
        imagen_thumb: formData.imagen_thumb || null,
        imagen_full: formData.imagen_full || null,
        tags: tagsArray,
        activo: formData.activo,
      };

      if (formData.id) {
        const { error: updateError } = await supabase
          .from("productos")
          .update(dataToSave)
          .eq("id", formData.id);

        if (updateError) throw updateError;

        const { data: productoActualizado, error: selectError } = await supabase
          .from("productos")
          .select("*")
          .eq("id", formData.id)
          .single();

        if (selectError) throw selectError;
        onSave(productoActualizado);
      } else {
        const { data: nuevoProducto, error: insertError } = await supabase
          .from("productos")
          .insert([dataToSave])
          .select()
          .single();

        if (insertError) throw insertError;
        onSave(nuevoProducto);
      }
    } catch (err) {
      console.error("Error guardando producto:", err);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.7)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        zIndex: 1000,
        padding: isMobile ? "10px" : "20px",
        overflowY: "auto",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "white",
          borderRadius: isMobile ? "16px" : "24px",
          boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
          maxWidth: isMobile ? "100%" : "1000px",
          width: "100%",
          margin: isMobile ? "10px 0" : "40px 0",
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
            padding: isMobile ? "16px 20px" : "24px 32px",
            borderTopLeftRadius: isMobile ? "16px" : "24px",
            borderTopRightRadius: isMobile ? "16px" : "24px",
            color: "white",
            flexShrink: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                flex: 1,
                minWidth: 0,
              }}
            >
              {producto && !isMobile && (
                <div style={{ display: "flex", gap: "8px", flexShrink: 0 }}>
                  <button
                    onClick={() => handleNavigate("prev")}
                    disabled={!canNavigatePrev}
                    style={{
                      padding: "8px",
                      borderRadius: "8px",
                      background: "rgba(255,255,255,0.2)",
                      border: "none",
                      color: "white",
                      cursor: canNavigatePrev ? "pointer" : "not-allowed",
                      opacity: canNavigatePrev ? 1 : 0.3,
                    }}
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    onClick={() => handleNavigate("next")}
                    disabled={!canNavigateNext}
                    style={{
                      padding: "8px",
                      borderRadius: "8px",
                      background: "rgba(255,255,255,0.2)",
                      border: "none",
                      color: "white",
                      cursor: canNavigateNext ? "pointer" : "not-allowed",
                      opacity: canNavigateNext ? 1 : 0.3,
                    }}
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>
              )}
              <h2
                style={{
                  fontSize: isMobile ? "18px" : "28px",
                  fontWeight: "900",
                  margin: 0,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {producto
                  ? `Editar: ${formData.nombre}`
                  : "Agregar Nuevo Producto"}
              </h2>
            </div>
            <button
              onClick={onClose}
              style={{
                background: "none",
                border: "none",
                color: "white",
                cursor: "pointer",
                padding: "8px",
                flexShrink: 0,
              }}
            >
              <X size={isMobile ? 24 : 28} />
            </button>
          </div>
        </div>

        {/* Form - SCROLLABLE */}
        <form
          onSubmit={handleSubmit}
          style={{
            padding: isMobile ? "20px" : "32px",
            overflowY: "auto",
            flex: 1,
          }}
        >
          {error && (
            <div
              style={{
                background: "#fee2e2",
                border: "1px solid #fecaca",
                borderRadius: "12px",
                padding: "16px",
                marginBottom: "20px",
                display: "flex",
                alignItems: "flex-start",
                gap: "12px",
              }}
            >
              <AlertCircle
                style={{ color: "#dc2626", flexShrink: 0, marginTop: "2px" }}
                size={20}
              />
              <div>
                <h4
                  style={{
                    fontWeight: "bold",
                    color: "#991b1b",
                    margin: "0 0 4px 0",
                  }}
                >
                  Error
                </h4>
                <p style={{ color: "#dc2626", fontSize: "14px", margin: 0 }}>
                  {error}
                </p>
              </div>
            </div>
          )}

          {/* Imágenes */}
          <div
            style={{
              background: "#eff6ff",
              border: "2px solid #bfdbfe",
              borderRadius: "16px",
              padding: isMobile ? "16px" : "24px",
              marginBottom: "24px",
            }}
          >
            <h3
              style={{
                fontWeight: "bold",
                color: "#1e40af",
                marginBottom: "16px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontSize: isMobile ? "14px" : "16px",
              }}
            >
              <ImageIcon size={20} />
              Imágenes del Producto
            </h3>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: isMobile ? "1fr" : "repeat(2, 1fr)",
                gap: "24px",
              }}
            >
              <ImageUploader
                label="Imagen Thumbnail (300x300)"
                existingUrl={formData.imagen_thumb}
                onUpload={(url) =>
                  setFormData({ ...formData, imagen_thumb: url })
                }
              />

              <ImageUploader
                label="Imagen Full (800x800)"
                existingUrl={formData.imagen_full}
                onUpload={(url) =>
                  setFormData({ ...formData, imagen_full: url })
                }
              />
            </div>

            <p
              style={{
                fontSize: "12px",
                color: "#1e40af",
                marginTop: "12px",
                margin: "12px 0 0 0",
              }}
            >
              💡 Sube tus fotos JPG, PNG o WebP - el sistema las optimiza
              automáticamente
            </p>
          </div>

          {/* Campos del formulario - CON BOX-SIZING */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: isMobile ? "1fr" : "repeat(2, 1fr)",
              gap: isMobile ? "16px" : "20px",
              marginBottom: "24px",
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "14px",
                  fontWeight: "700",
                  color: "#374151",
                  marginBottom: "8px",
                }}
              >
                <Hash
                  size={16}
                  style={{ display: "inline", marginRight: "4px" }}
                />
                SKU *
              </label>
              <input
                type="text"
                required
                value={formData.sku}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    sku: e.target.value.toUpperCase(),
                  })
                }
                placeholder="BEB001"
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  border: "2px solid #e5e7eb",
                  borderRadius: "12px",
                  fontSize: "15px",
                  outline: "none",
                  boxSizing: "border-box",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#667eea")}
                onBlur={(e) => (e.target.style.borderColor = "#e5e7eb")}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "14px",
                  fontWeight: "700",
                  color: "#374151",
                  marginBottom: "8px",
                }}
              >
                <Package
                  size={16}
                  style={{ display: "inline", marginRight: "4px" }}
                />
                Nombre del Producto *
              </label>
              <input
                type="text"
                required
                value={formData.nombre}
                onChange={(e) =>
                  setFormData({ ...formData, nombre: e.target.value })
                }
                placeholder="Coca Cola 2.5L"
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  border: "2px solid #e5e7eb",
                  borderRadius: "12px",
                  fontSize: "15px",
                  outline: "none",
                  boxSizing: "border-box",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#667eea")}
                onBlur={(e) => (e.target.style.borderColor = "#e5e7eb")}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "14px",
                  fontWeight: "700",
                  color: "#374151",
                  marginBottom: "8px",
                }}
              >
                <Filter
                  size={16}
                  style={{ display: "inline", marginRight: "4px" }}
                />
                Categoría *
              </label>
              <select
                required
                value={formData.categoria_id}
                onChange={(e) =>
                  setFormData({ ...formData, categoria_id: e.target.value })
                }
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  border: "2px solid #e5e7eb",
                  borderRadius: "12px",
                  fontSize: "15px",
                  background: "white",
                  outline: "none",
                  boxSizing: "border-box",
                }}
              >
                <option value="">Seleccionar categoría</option>
                {categorias.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.icono} {cat.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "14px",
                  fontWeight: "700",
                  color: "#374151",
                  marginBottom: "8px",
                }}
              >
                <MapPin
                  size={16}
                  style={{ display: "inline", marginRight: "4px" }}
                />
                Ubicación
              </label>
              <input
                type="text"
                value={formData.ubicacion}
                onChange={(e) =>
                  setFormData({ ...formData, ubicacion: e.target.value })
                }
                placeholder="Refrigerador, Góndola A..."
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  border: "2px solid #e5e7eb",
                  borderRadius: "12px",
                  fontSize: "15px",
                  outline: "none",
                  boxSizing: "border-box",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#667eea")}
                onBlur={(e) => (e.target.style.borderColor = "#e5e7eb")}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "14px",
                  fontWeight: "700",
                  color: "#374151",
                  marginBottom: "8px",
                }}
              >
                📦 Stock Actual *
              </label>
              <input
                type="number"
                min="0"
                required
                value={formData.stock_actual}
                onChange={(e) =>
                  setFormData({ ...formData, stock_actual: e.target.value })
                }
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  border: "2px solid #e5e7eb",
                  borderRadius: "12px",
                  fontSize: "15px",
                  outline: "none",
                  boxSizing: "border-box",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#667eea")}
                onBlur={(e) => (e.target.style.borderColor = "#e5e7eb")}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "14px",
                  fontWeight: "700",
                  color: "#374151",
                  marginBottom: "8px",
                }}
              >
                ⚠️ Stock Mínimo
              </label>
              <input
                type="number"
                min="0"
                value={formData.stock_minimo}
                onChange={(e) =>
                  setFormData({ ...formData, stock_minimo: e.target.value })
                }
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  border: "2px solid #e5e7eb",
                  borderRadius: "12px",
                  fontSize: "15px",
                  outline: "none",
                  boxSizing: "border-box",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#667eea")}
                onBlur={(e) => (e.target.style.borderColor = "#e5e7eb")}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "14px",
                  fontWeight: "700",
                  color: "#374151",
                  marginBottom: "8px",
                }}
              >
                <DollarSign
                  size={16}
                  style={{ display: "inline", marginRight: "4px" }}
                />
                Precio Venta (USD) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={formData.precio_venta}
                onChange={(e) =>
                  setFormData({ ...formData, precio_venta: e.target.value })
                }
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  border: "2px solid #e5e7eb",
                  borderRadius: "12px",
                  fontSize: "15px",
                  outline: "none",
                  boxSizing: "border-box",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#667eea")}
                onBlur={(e) => (e.target.style.borderColor = "#e5e7eb")}
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "14px",
                  fontWeight: "700",
                  color: "#374151",
                  marginBottom: "8px",
                }}
              >
                💵 Precio Costo (USD)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.precio_costo}
                onChange={(e) =>
                  setFormData({ ...formData, precio_costo: e.target.value })
                }
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  border: "2px solid #e5e7eb",
                  borderRadius: "12px",
                  fontSize: "15px",
                  outline: "none",
                  boxSizing: "border-box",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#667eea")}
                onBlur={(e) => (e.target.style.borderColor = "#e5e7eb")}
              />
            </div>
          </div>

          <div style={{ marginBottom: "24px" }}>
            <label
              style={{
                display: "block",
                fontSize: "14px",
                fontWeight: "700",
                color: "#374151",
                marginBottom: "8px",
              }}
            >
              <Tag
                size={16}
                style={{ display: "inline", marginRight: "4px" }}
              />
              Tags para Búsqueda
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="coca, cola, gaseosa, refresco"
              style={{
                width: "100%",
                padding: "12px 16px",
                border: "2px solid #e5e7eb",
                borderRadius: "12px",
                fontSize: "15px",
                outline: "none",
                boxSizing: "border-box",
              }}
              onFocus={(e) => (e.target.style.borderColor = "#667eea")}
              onBlur={(e) => (e.target.style.borderColor = "#e5e7eb")}
            />
            <p style={{ fontSize: "12px", color: "#9ca3af", marginTop: "4px" }}>
              Separados por comas - ayuda a encontrar el producto
            </p>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              marginBottom: "24px",
            }}
          >
            <input
              type="checkbox"
              id="activo"
              checked={formData.activo}
              onChange={(e) =>
                setFormData({ ...formData, activo: e.target.checked })
              }
              style={{ width: "20px", height: "20px" }}
            />
            <label
              htmlFor="activo"
              style={{ fontSize: "14px", fontWeight: "700", color: "#374151" }}
            >
              Producto activo (visible en el sistema)
            </label>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: isMobile ? "column" : "row",
              gap: "12px",
              paddingTop: "16px",
              borderTop: "2px solid #e5e7eb",
            }}
          >
            <button
              type="button"
              onClick={onClose}
              style={{
                flex: 1,
                padding: "16px",
                background: "white",
                border: "2px solid #e5e7eb",
                borderRadius: "12px",
                fontWeight: "bold",
                color: "#374151",
                cursor: "pointer",
                fontSize: isMobile ? "14px" : "15px",
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-gradient-green"
              style={{
                flex: 1,
                padding: "16px",
                border: "none",
                borderRadius: "12px",
                fontWeight: "bold",
                color: "white",
                cursor: saving ? "not-allowed" : "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                opacity: saving ? 0.5 : 1,
                fontSize: isMobile ? "14px" : "15px",
              }}
            >
              {saving ? (
                <>
                  <Loader className="animate-spin" size={20} />
                  Guardando...
                </>
              ) : (
                <>
                  <Save size={20} />
                  {producto ? "Guardar Cambios" : "Crear Producto"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================
// FILA DE PRODUCTO (Desktop) / CARD (Mobile)
// ============================================
function ProductRow({ producto, categoria, onEdit, onDelete, isMobile }) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!confirm("¿Estás seguro de eliminar este producto?")) return;

    setDeleting(true);
    try {
      const { error } = await supabase
        .from("productos")
        .delete()
        .eq("id", producto.id);
      if (error) throw error;
      onDelete(producto.id);
    } catch (err) {
      console.error("Error eliminando:", err);
      alert("Error al eliminar el producto");
    } finally {
      setDeleting(false);
    }
  };

  const estado =
    producto.estado ||
    (producto.stock_actual === 0
      ? "agotado"
      : producto.stock_actual <= producto.stock_minimo
      ? "bajo_stock"
      : "disponible");

  const estadoColors = {
    disponible: { bg: "#d1fae5", text: "#065f46" },
    bajo_stock: { bg: "#fef3c7", text: "#92400e" },
    agotado: { bg: "#fee2e2", text: "#991b1b" },
  };

  const config = estadoColors[estado];

  // Mobile Card View
  if (isMobile) {
    return (
      <div
        style={{
          background: "white",
          borderRadius: "12px",
          padding: "16px",
          marginBottom: "12px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
        }}
      >
        <div style={{ display: "flex", gap: "12px", marginBottom: "12px" }}>
          {producto.imagen_thumb ? (
            <img
              src={producto.imagen_thumb}
              alt={producto.nombre}
              style={{
                width: "64px",
                height: "64px",
                objectFit: "cover",
                borderRadius: "8px",
                flexShrink: 0,
              }}
              onError={(e) =>
                (e.target.src =
                  "https://via.placeholder.com/100?text=Sin+Imagen")
              }
            />
          ) : (
            <div
              style={{
                width: "64px",
                height: "64px",
                background: "#f3f4f6",
                borderRadius: "8px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <ImageIcon size={24} style={{ color: "#9ca3af" }} />
            </div>
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontWeight: "700",
                color: "#1f2937",
                fontSize: "14px",
                marginBottom: "2px",
              }}
            >
              {producto.nombre}
            </div>
            <div style={{ fontSize: "11px", color: "#9ca3af" }}>
              SKU: {producto.sku}
            </div>
            <div
              style={{ fontSize: "12px", color: "#6b7280", marginTop: "4px" }}
            >
              {categoria?.nombre || "-"}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, 1fr)",
            gap: "8px",
            marginBottom: "12px",
          }}
        >
          <div>
            <div
              style={{
                fontSize: "10px",
                color: "#9ca3af",
                marginBottom: "2px",
              }}
            >
              STOCK
            </div>
            <span
              style={{
                background: config.bg,
                color: config.text,
                padding: "4px 8px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: "bold",
                display: "inline-block",
              }}
            >
              {producto.stock_actual}
            </span>
          </div>
          <div>
            <div
              style={{
                fontSize: "10px",
                color: "#9ca3af",
                marginBottom: "2px",
              }}
            >
              PRECIO
            </div>
            <div
              style={{ fontWeight: "700", fontSize: "14px", color: "#1f2937" }}
            >
              ${parseFloat(producto.precio_venta || 0).toFixed(2)}
            </div>
          </div>
          <div>
            <div
              style={{
                fontSize: "10px",
                color: "#9ca3af",
                marginBottom: "2px",
              }}
            >
              UBICACIÓN
            </div>
            <div style={{ fontSize: "12px", color: "#6b7280" }}>
              {producto.ubicacion || "-"}
            </div>
          </div>
          <div>
            <div
              style={{
                fontSize: "10px",
                color: "#9ca3af",
                marginBottom: "2px",
              }}
            >
              ESTADO
            </div>
            <span
              style={{
                background: producto.activo ? "#dbeafe" : "#f3f4f6",
                color: producto.activo ? "#1e40af" : "#6b7280",
                padding: "4px 8px",
                borderRadius: "6px",
                fontSize: "11px",
                fontWeight: "bold",
                display: "inline-block",
              }}
            >
              {producto.activo ? "Activo" : "Inactivo"}
            </span>
          </div>
        </div>

        <div style={{ display: "flex", gap: "8px" }}>
          <button
            onClick={() => onEdit(producto)}
            style={{
              flex: 1,
              padding: "10px",
              background: "#eff6ff",
              color: "#2563eb",
              borderRadius: "8px",
              border: "none",
              cursor: "pointer",
              fontWeight: "600",
              fontSize: "13px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
            }}
          >
            <Edit2 size={16} />
            Editar
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            style={{
              flex: 1,
              padding: "10px",
              background: "#fee2e2",
              color: "#dc2626",
              borderRadius: "8px",
              border: "none",
              cursor: deleting ? "not-allowed" : "pointer",
              opacity: deleting ? 0.5 : 1,
              fontWeight: "600",
              fontSize: "13px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
            }}
          >
            {deleting ? (
              <Loader className="animate-spin" size={16} />
            ) : (
              <Trash2 size={16} />
            )}
            Eliminar
          </button>
        </div>
      </div>
    );
  }

  // Desktop Table Row
  return (
    <tr style={{ borderBottom: "1px solid #e5e7eb" }}>
      <td style={{ padding: "16px" }}>
        {producto.imagen_thumb ? (
          <img
            src={producto.imagen_thumb}
            alt={producto.nombre}
            style={{
              width: "56px",
              height: "56px",
              objectFit: "cover",
              borderRadius: "12px",
            }}
            onError={(e) =>
              (e.target.src = "https://via.placeholder.com/100?text=Sin+Imagen")
            }
          />
        ) : (
          <div
            style={{
              width: "56px",
              height: "56px",
              background: "#f3f4f6",
              borderRadius: "12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ImageIcon size={24} style={{ color: "#9ca3af" }} />
          </div>
        )}
      </td>
      <td style={{ padding: "16px" }}>
        <div style={{ fontWeight: "700", color: "#1f2937", fontSize: "15px" }}>
          {producto.nombre}
        </div>
        <div style={{ fontSize: "12px", color: "#9ca3af", marginTop: "2px" }}>
          SKU: {producto.sku}
        </div>
      </td>
      <td style={{ padding: "16px", fontSize: "14px", color: "#6b7280" }}>
        {categoria?.nombre || "-"}
      </td>
      <td style={{ padding: "16px" }}>
        <span
          style={{
            background: config.bg,
            color: config.text,
            padding: "6px 12px",
            borderRadius: "12px",
            fontSize: "13px",
            fontWeight: "bold",
          }}
        >
          {producto.stock_actual}
        </span>
      </td>
      <td style={{ padding: "16px", fontSize: "14px", color: "#6b7280" }}>
        {producto.ubicacion || "-"}
      </td>
      <td
        style={{
          padding: "16px",
          fontWeight: "700",
          fontSize: "15px",
          color: "#1f2937",
        }}
      >
        ${parseFloat(producto.precio_venta || 0).toFixed(2)}
      </td>
      <td style={{ padding: "16px" }}>
        <span
          style={{
            background: producto.activo ? "#dbeafe" : "#f3f4f6",
            color: producto.activo ? "#1e40af" : "#6b7280",
            padding: "6px 12px",
            borderRadius: "8px",
            fontSize: "12px",
            fontWeight: "bold",
          }}
        >
          {producto.activo ? "Activo" : "Inactivo"}
        </span>
      </td>
      <td style={{ padding: "16px" }}>
        <div style={{ display: "flex", gap: "8px" }}>
          <button
            onClick={() => onEdit(producto)}
            style={{
              padding: "10px",
              background: "#eff6ff",
              color: "#2563eb",
              borderRadius: "10px",
              border: "none",
              cursor: "pointer",
            }}
            title="Editar"
          >
            <Edit2 size={18} />
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            style={{
              padding: "10px",
              background: "#fee2e2",
              color: "#dc2626",
              borderRadius: "10px",
              border: "none",
              cursor: deleting ? "not-allowed" : "pointer",
              opacity: deleting ? 0.5 : 1,
            }}
            title="Eliminar"
          >
            {deleting ? (
              <Loader className="animate-spin" size={18} />
            ) : (
              <Trash2 size={18} />
            )}
          </button>
        </div>
      </td>
    </tr>
  );
}

// ============================================
// COMPONENTE PRINCIPAL - RESPONSIVE
// ============================================
export default function ControlInventario() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [categoriaFiltro, setCategoriaFiltro] = useState("todas");
  const [showModal, setShowModal] = useState(false);
  const [productoEditar, setProductoEditar] = useState(null);
  const [mensaje, setMensaje] = useState(null);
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
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      setLoading(true);

      const { data: categoriasData } = await supabase
        .from("categorias")
        .select("*")
        .order("nombre");
      setCategorias(categoriasData || []);

      const { data: productosData } = await supabase
        .from("productos")
        .select("*")
        .order("nombre");

      const productosConCategoria = (productosData || []).map((producto) => {
        const categoria = categoriasData?.find(
          (c) => c.id === producto.categoria_id
        );
        return { ...producto, categoria: categoria || null };
      });

      setProductos(productosConCategoria);
    } catch (err) {
      console.error("Error cargando datos:", err);
    } finally {
      setLoading(false);
    }
  };

  const productosFiltrados = productos.filter((p) => {
    const matchBusqueda =
      !busqueda ||
      p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      p.sku.toLowerCase().includes(busqueda.toLowerCase());

    const matchCategoria =
      categoriaFiltro === "todas" || p.categoria_id === categoriaFiltro;

    return matchBusqueda && matchCategoria;
  });

  const handleAgregarNuevo = () => {
    setProductoEditar(null);
    setShowModal(true);
  };

  const handleEditar = (producto) => {
    setProductoEditar(producto);
    setShowModal(true);
  };

  const handleSave = async () => {
    setShowModal(false);
    await cargarDatos();
    setMensaje({
      tipo: "success",
      texto: productoEditar
        ? "Producto actualizado exitosamente"
        : "Producto creado exitosamente",
    });
    setTimeout(() => setMensaje(null), 3000);
  };

  const handleDelete = (id) => {
    setProductos(productos.filter((p) => p.id !== id));
    setMensaje({ tipo: "success", texto: "Producto eliminado exitosamente" });
    setTimeout(() => setMensaje(null), 3000);
  };

  const stats = {
    total: productos.length,
    activos: productos.filter((p) => p.activo).length,
    bajoStock: productos.filter(
      (p) => p.stock_actual > 0 && p.stock_actual <= p.stock_minimo
    ).length,
    agotados: productos.filter((p) => p.stock_actual === 0).length,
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
        <Loader className="animate-spin" size={64} style={{ color: "white" }} />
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
            display: "flex",
            flexDirection: isMobile ? "column" : "row",
            gap: isMobile ? "12px" : "0",
            alignItems: isMobile ? "stretch" : "center",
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
              📦 Control de Inventario
            </h1>
            <p
              style={{
                fontSize: isMobile ? "12px" : "14px",
                color: "#6b7280",
                marginTop: "4px",
              }}
            >
              Gestión completa de productos
            </p>
          </div>
          <button
            onClick={handleAgregarNuevo}
            className="bg-gradient-green"
            style={{
              color: "white",
              padding: isMobile ? "14px 24px" : "16px 32px",
              borderRadius: "12px",
              fontWeight: "bold",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              border: "none",
              fontSize: isMobile ? "14px" : "16px",
              width: isMobile ? "100%" : "auto",
            }}
          >
            <Plus size={20} />
            Agregar Producto
          </button>
        </div>
      </header>

      <div
        style={{
          maxWidth: "1400px",
          margin: "0 auto",
          padding: isMobile ? "20px 16px" : "32px",
        }}
      >
        {/* Mensaje */}
        {mensaje && (
          <div
            style={{
              marginBottom: "16px",
              padding: "12px 16px",
              borderRadius: "12px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              background: mensaje.tipo === "success" ? "#d1fae5" : "#fee2e2",
              border: `2px solid ${
                mensaje.tipo === "success" ? "#6ee7b7" : "#fecaca"
              }`,
              fontSize: isMobile ? "13px" : "14px",
            }}
          >
            {mensaje.tipo === "success" ? (
              <CheckCircle
                style={{ color: "#065f46", flexShrink: 0 }}
                size={18}
              />
            ) : (
              <AlertCircle
                style={{ color: "#991b1b", flexShrink: 0 }}
                size={18}
              />
            )}
            <span
              style={{
                color: mensaje.tipo === "success" ? "#065f46" : "#991b1b",
                fontWeight: "600",
              }}
            >
              {mensaje.texto}
            </span>
          </div>
        )}

        {/* Stats - RESPONSIVE */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isMobile
              ? "repeat(2, 1fr)"
              : "repeat(auto-fit, minmax(160px, 1fr))",
            gap: isMobile ? "10px" : "16px",
            marginBottom: isMobile ? "20px" : "32px",
          }}
        >
          <div
            className="bg-gradient-main"
            style={{
              borderRadius: "12px",
              padding: isMobile ? "16px 12px" : "24px",
              textAlign: "center",
              color: "white",
              boxShadow: "0 4px 15px rgba(102,126,234,0.3)",
            }}
          >
            <div
              style={{
                fontSize: isMobile ? "10px" : "12px",
                opacity: 0.9,
                fontWeight: "600",
                marginBottom: "2px",
              }}
            >
              Total
            </div>
            <div
              style={{
                fontSize: isMobile ? "32px" : "48px",
                fontWeight: "900",
              }}
            >
              {stats.total}
            </div>
          </div>
          <div
            style={{
              background: "linear-gradient(135deg, #11998e, #38ef7d)",
              borderRadius: "12px",
              padding: isMobile ? "16px 12px" : "24px",
              textAlign: "center",
              color: "white",
              boxShadow: "0 4px 15px rgba(17,153,142,0.3)",
            }}
          >
            <div
              style={{
                fontSize: isMobile ? "10px" : "12px",
                opacity: 0.9,
                fontWeight: "600",
                marginBottom: "2px",
              }}
            >
              Disponibles
            </div>
            <div
              style={{
                fontSize: isMobile ? "32px" : "48px",
                fontWeight: "900",
              }}
            >
              {stats.activos}
            </div>
          </div>
          <div
            style={{
              background: "linear-gradient(135deg, #fa709a, #fee140)",
              borderRadius: "12px",
              padding: isMobile ? "16px 12px" : "24px",
              textAlign: "center",
              color: "white",
              boxShadow: "0 4px 15px rgba(250,112,154,0.3)",
            }}
          >
            <div
              style={{
                fontSize: isMobile ? "10px" : "12px",
                opacity: 0.9,
                fontWeight: "600",
                marginBottom: "2px",
              }}
            >
              Bajo Stock
            </div>
            <div
              style={{
                fontSize: isMobile ? "32px" : "48px",
                fontWeight: "900",
              }}
            >
              {stats.bajoStock}
            </div>
          </div>
          <div
            style={{
              background: "linear-gradient(135deg, #f093fb, #f5576c)",
              borderRadius: "12px",
              padding: isMobile ? "16px 12px" : "24px",
              textAlign: "center",
              color: "white",
              boxShadow: "0 4px 15px rgba(240,147,251,0.3)",
            }}
          >
            <div
              style={{
                fontSize: isMobile ? "10px" : "12px",
                opacity: 0.9,
                fontWeight: "600",
                marginBottom: "2px",
              }}
            >
              Agotados
            </div>
            <div
              style={{
                fontSize: isMobile ? "32px" : "48px",
                fontWeight: "900",
              }}
            >
              {stats.agotados}
            </div>
          </div>
        </div>

        {/* Búsqueda - RESPONSIVE Y COMPACTA */}
        <div
          style={{
            background: "white",
            borderRadius: "16px",
            boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
            padding: isMobile ? "12px" : "16px",
            marginBottom: isMobile ? "16px" : "24px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: isMobile ? "column" : "row",
              gap: "10px",
            }}
          >
            {/* Input búsqueda */}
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
                placeholder="Buscar por nombre o SKU..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                style={{
                  width: "100%",
                  paddingLeft: busqueda ? "14px" : "40px",
                  padding: isMobile ? "12px 12px 12px 40px" : "14px",
                  border: "2px solid #e5e7eb",
                  borderRadius: "10px",
                  fontSize: isMobile ? "14px" : "15px",
                  outline: "none",
                  boxSizing: "border-box",
                  transition: "padding-left 0.2s ease",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#667eea")}
                onBlur={(e) => (e.target.style.borderColor = "#e5e7eb")}
              />
            </div>
            {/* Select categorías - MÁS COMPACTO */}
            <select
              value={categoriaFiltro}
              onChange={(e) => setCategoriaFiltro(e.target.value)}
              style={{
                padding: isMobile ? "12px 14px" : "14px 18px",
                border: "2px solid #e5e7eb",
                borderRadius: "10px",
                fontSize: isMobile ? "13px" : "14px",
                background: "white",
                cursor: "pointer",
                outline: "none",
                minWidth: isMobile ? "100%" : "180px",
                maxWidth: isMobile ? "100%" : "220px",
                fontWeight: "600",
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
        </div>

        {/* Productos - TABLE (Desktop) / CARDS (Mobile) */}
        {isMobile ? (
          // MOBILE: Cards
          <div>
            {productosFiltrados.length === 0 ? (
              <div
                style={{
                  background: "white",
                  borderRadius: "12px",
                  padding: "40px 20px",
                  textAlign: "center",
                  color: "#9ca3af",
                }}
              >
                No se encontraron productos
              </div>
            ) : (
              productosFiltrados.map((producto) => (
                <ProductRow
                  key={producto.id}
                  producto={producto}
                  categoria={producto.categoria}
                  onEdit={handleEditar}
                  onDelete={handleDelete}
                  isMobile={true}
                />
              ))
            )}
          </div>
        ) : (
          // DESKTOP: Table
          <div
            style={{
              background: "white",
              borderRadius: "20px",
              boxShadow: "0 8px 30px rgba(0,0,0,0.08)",
              overflow: "hidden",
            }}
          >
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead
                style={{
                  background: "#f9fafb",
                  borderBottom: "2px solid #e5e7eb",
                }}
              >
                <tr>
                  <th
                    style={{
                      padding: "16px",
                      textAlign: "left",
                      fontSize: "11px",
                      fontWeight: "700",
                      color: "#6b7280",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    Imagen
                  </th>
                  <th
                    style={{
                      padding: "16px",
                      textAlign: "left",
                      fontSize: "11px",
                      fontWeight: "700",
                      color: "#6b7280",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    Producto
                  </th>
                  <th
                    style={{
                      padding: "16px",
                      textAlign: "left",
                      fontSize: "11px",
                      fontWeight: "700",
                      color: "#6b7280",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    Categoría
                  </th>
                  <th
                    style={{
                      padding: "16px",
                      textAlign: "left",
                      fontSize: "11px",
                      fontWeight: "700",
                      color: "#6b7280",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    Stock
                  </th>
                  <th
                    style={{
                      padding: "16px",
                      textAlign: "left",
                      fontSize: "11px",
                      fontWeight: "700",
                      color: "#6b7280",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    Ubicación
                  </th>
                  <th
                    style={{
                      padding: "16px",
                      textAlign: "left",
                      fontSize: "11px",
                      fontWeight: "700",
                      color: "#6b7280",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    Precio
                  </th>
                  <th
                    style={{
                      padding: "16px",
                      textAlign: "left",
                      fontSize: "11px",
                      fontWeight: "700",
                      color: "#6b7280",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    Estado
                  </th>
                  <th
                    style={{
                      padding: "16px",
                      textAlign: "left",
                      fontSize: "11px",
                      fontWeight: "700",
                      color: "#6b7280",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {productosFiltrados.length === 0 ? (
                  <tr>
                    <td
                      colSpan="8"
                      style={{
                        padding: "60px",
                        textAlign: "center",
                        color: "#9ca3af",
                      }}
                    >
                      No se encontraron productos
                    </td>
                  </tr>
                ) : (
                  productosFiltrados.map((producto) => (
                    <ProductRow
                      key={producto.id}
                      producto={producto}
                      categoria={producto.categoria}
                      onEdit={handleEditar}
                      onDelete={handleDelete}
                      isMobile={false}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <ProductModal
          producto={productoEditar}
          categorias={categorias}
          todosProductos={productosFiltrados}
          onClose={() => setShowModal(false)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
