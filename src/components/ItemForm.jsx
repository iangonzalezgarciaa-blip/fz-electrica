import { useEffect, useState } from "react";
import { Field } from "./ui.jsx";
import { CATEGORIES, uid } from "../lib/store.js";
import { safeUrl } from "../lib/format.js";

const BLANK = {
  material: { type: "Conductores", unit: "un", desc: "", qty: "", unitPrice: "", link: "", note: "" },
  mano: { unit: "gl", desc: "", qty: "1", unitPrice: "", link: "", note: "" },
  descuento: { desc: "Descuento", mode: "pct", value: "", scope: "total" }
};
const UNITS = { material: ["un", "m", "m²", "m³", "kg", "cj", "lt", "rollo"], mano: ["gl", "hr", "día", "un", "punto"] };
const OLD_UNITS = { m2: "m²", m3: "m³" };
const LABEL = { material: "Material", mano: "Mano de obra", descuento: "Descuento" };

export default function ItemForm({ editing, onSubmit, onCancel, catalog, onCatalog }) {
  const [kind, setKind] = useState("material");
  const [form, setForm] = useState(BLANK.material);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editing) return;
    setKind(editing.kind);
    setForm({ ...BLANK[editing.kind], ...editing, unit: OLD_UNITS[editing.unit] || editing.unit });
    setError("");
  }, [editing]);

  const bind = (key) => ({ value: form[key] ?? "", onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  const pick = (k) => { setKind(k); setForm(BLANK[k]); setError(""); if (editing) onCancel(); };

  const build = () => {
    const desc = String(form.desc).trim();
    if (!desc) return setError("Falta la descripción.");
    const id = editing?.id || uid();
    if (kind === "descuento") {
      const value = Number(form.value);
      if (!(value > 0) || (form.mode === "pct" && value > 100)) return setError("Revisa el valor del descuento.");
      return { id, kind, desc, mode: form.mode, value, scope: form.scope };
    }
    const qty = Number(form.qty);
    const unitPrice = Number(form.unitPrice);
    if (!(qty > 0) || form.unitPrice === "" || !(unitPrice >= 0)) return setError("Revisa cantidad y precio.");
    if (form.link?.trim() && !safeUrl(form.link)) return setError("El link no es válido.");
    return { ...form, id, kind, desc, qty, unitPrice: Math.round(unitPrice) };
  };

  const submit = (e) => {
    e.preventDefault();
    const item = build();
    if (!item) return;
    onSubmit(item);
    setForm(BLANK[kind]);
    setError("");
  };

  const fromCatalog = (e) => {
    const found = catalog.find((c) => c.id === e.target.value);
    if (found) setForm({ ...form, ...found, qty: form.qty, id: undefined });
  };

  const saved = catalog.filter((c) => c.kind === kind);

  return (
    <form className="item-form" onSubmit={submit} noValidate>
      <div className="segmented">
        {Object.keys(LABEL).map((k) => (
          <button type="button" key={k} className={k === kind ? "on" : ""} onClick={() => pick(k)}>{LABEL[k]}</button>
        ))}
      </div>

      <div className="grid">
        {kind !== "descuento" && saved.length > 0 && (
          <Field label="Desde el catálogo" wide>
            <select value="" onChange={fromCatalog}>
              <option value="">Elegir guardado…</option>
              {saved.map((c) => <option key={c.id} value={c.id}>{c.desc}</option>)}
            </select>
          </Field>
        )}

        <Field label="Descripción" wide>
          <textarea rows="2" maxLength="400" {...bind("desc")} placeholder={kind === "mano" ? "Ej: Instalación de tablero" : "Ej: Cable THHN 2,5 mm² rojo"} />
        </Field>

        {kind === "material" && (
          <Field label="Categoría">
            <select {...bind("type")}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </Field>
        )}

        {kind === "descuento" ? (
          <>
            <Field label="Tipo">
              <select {...bind("mode")}><option value="pct">Porcentaje (%)</option><option value="amount">Monto ($)</option></select>
            </Field>
            <Field label="Valor"><input type="number" min="0" inputMode="decimal" {...bind("value")} /></Field>
            <Field label="Se aplica a" wide>
              <select {...bind("scope")}><option value="total">Todo</option><option value="material">Materiales</option><option value="mano">Mano de obra</option></select>
            </Field>
          </>
        ) : (
          <>
            <Field label="Unidad">
              <select {...bind("unit")}>{UNITS[kind].map((u) => <option key={u}>{u}</option>)}</select>
            </Field>
            <Field label="Cantidad"><input type="number" min="0" step="any" inputMode="decimal" {...bind("qty")} /></Field>
            <Field label="Precio unitario (CLP)"><input type="number" min="0" step="any" inputMode="numeric" {...bind("unitPrice")} /></Field>
            <Field label="Link del producto" wide><input inputMode="url" {...bind("link")} placeholder="https://…" /></Field>
            <Field label="Observación del ítem" wide><input maxLength="200" {...bind("note")} /></Field>
          </>
        )}
      </div>

      {error && <p className="error">{error}</p>}

      <div className="row">
        <button className="btn solid" type="submit">{editing ? "Guardar cambios" : "Agregar"}</button>
        {editing && <button className="btn" type="button" onClick={() => { onCancel(); setForm(BLANK[kind]); }}>Cancelar</button>}
        {kind !== "descuento" && (
          <button className="btn" type="button" onClick={() => { const item = build(); if (item) onCatalog(item); }}>
            Guardar en catálogo
          </button>
        )}
      </div>
    </form>
  );
}
