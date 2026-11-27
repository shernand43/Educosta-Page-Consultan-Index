"use client";

import { useState, type FormEvent } from "react";
import { Modal } from "./ui";

export type ReporteInicial = {
  entidad: "ARTICULO" | "INVESTIGADOR" | "OTRO";
  referencia: string;
};

type Estado = "idle" | "enviando" | "ok" | "error";

export default function ReporteModal({ inicial, onClose }: { inicial: ReporteInicial; onClose: () => void }) {
  const [v, setV] = useState({
    nombre: "",
    correo: "",
    rol: "",
    entidad: inicial.entidad as string,
    referencia: inicial.referencia.slice(0, 150),
    descripcion: "",
    sitio_web: "", // honeypot
  });
  const [estado, setEstado] = useState<Estado>("idle");
  const [mensaje, setMensaje] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});

  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((s) => ({ ...s, [k]: e.target.value }));

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (estado === "enviando") return;
    setEstado("enviando");
    setMensaje("");
    setErrores({});
    try {
      const r = await fetch("/api/reportes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(v),
      });
      const json = (await r.json().catch(() => ({}))) as { error?: string; errores?: Record<string, string> };
      if (r.ok) {
        setEstado("ok");
        return;
      }
      setErrores(json.errores ?? {});
      setMensaje(json.error ?? "No pudimos guardar tu reporte. Intenta de nuevo.");
      setEstado("error");
    } catch {
      // Error de red: los datos escritos se conservan en el estado del formulario.
      setMensaje("Sin conexión con el servidor. Tus datos siguen aquí; intenta de nuevo.");
      setEstado("error");
    }
  }

  if (estado === "ok") {
    return (
      <Modal
        nivel={50}
        titulo="Reporte enviado"
        onClose={onClose}
        pie={
          <button className="btn-primary" onClick={onClose}>
            Cerrar
          </button>
        }
      >
        <p className="text-sm text-ink" role="status">
          Gracias, <strong>{v.nombre}</strong>. Recibimos tu reporte y el equipo del registro lo revisará. Si hace
          falta, te contactaremos al correo <strong>{v.correo}</strong>.
        </p>
      </Modal>
    );
  }

  const enviando = estado === "enviando";
  const err = (k: string) =>
    errores[k] ? (
      <span className="mt-1 block text-xs text-brand" role="alert">
        {errores[k]}
      </span>
    ) : null;

  return (
    <Modal
      nivel={50}
      titulo="Reportar un error"
      subtitulo="Cuéntanos qué no cuadra para que el equipo del registro lo revise."
      onClose={onClose}
      pie={
        <>
          <button type="button" className="btn-ghost" onClick={onClose} disabled={enviando}>
            Cancelar
          </button>
          <button type="submit" form="form-reporte" className="btn-primary" disabled={enviando}>
            {enviando ? "Enviando…" : "Enviar reporte"}
          </button>
        </>
      }
    >
      <form id="form-reporte" onSubmit={enviar} className="grid gap-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            Nombre completo *
            <input className="field mt-1" required maxLength={150} value={v.nombre} onChange={set("nombre")} autoComplete="name" />
            {err("nombre")}
          </label>
          <label className="block text-sm font-medium">
            Correo de contacto *
            <input className="field mt-1" type="email" required maxLength={180} value={v.correo} onChange={set("correo")} autoComplete="email" />
            {err("correo")}
          </label>
        </div>
        <label className="block text-sm font-medium">
          Rol o dependencia *
          <input
            className="field mt-1"
            required
            maxLength={80}
            placeholder="Ej.: Consultor externo, Profesor, Dirección de Investigación"
            value={v.rol}
            onChange={set("rol")}
          />
          {err("rol")}
        </label>
        <div className="grid gap-4 sm:grid-cols-[11rem_1fr]">
          <label className="block text-sm font-medium">
            Tipo de registro *
            <select className="field mt-1" value={v.entidad} onChange={set("entidad")}>
              <option value="ARTICULO">Artículo</option>
              <option value="INVESTIGADOR">Investigador</option>
              <option value="OTRO">Otro</option>
            </select>
            {err("entidad")}
          </label>
          <label className="block text-sm font-medium">
            Registro o referencia consultada *
            <input className="field mt-1" required maxLength={150} value={v.referencia} onChange={set("referencia")} />
            {err("referencia")}
          </label>
        </div>
        <label className="block text-sm font-medium">
          Descripción del error *
          <textarea
            className="field mt-1 min-h-32"
            required
            maxLength={5000}
            placeholder="¿Qué dato parece incorrecto o faltante y cuál sería el valor correcto?"
            value={v.descripcion}
            onChange={set("descripcion")}
          />
          {err("descripcion")}
        </label>
        {/* Honeypot: oculto para personas */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>
            No llenar
            <input tabIndex={-1} autoComplete="off" value={v.sitio_web} onChange={set("sitio_web")} />
          </label>
        </div>
        {mensaje && (
          <p className="rounded-md border border-brand/30 bg-brand/5 px-3 py-2 text-sm text-brand" role="alert">
            {mensaje}
          </p>
        )}
      </form>
    </Modal>
  );
}
