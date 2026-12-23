import { useState } from "react";
import { Card, Field, Switch } from "./ui.jsx";
import ItemForm from "./ItemForm.jsx";
import { CATEGORIES, CLIENT_FIELDS, uid } from "../lib/store.js";
import { clp, pct } from "../lib/format.js";
import { lineTotal } from "../lib/calc.js";

export default function Editor({ doc, setDoc, info, catalog, setCatalog, notify }) {
  const [editing, setEditing] = useState(null);
  const { meta, client, project, fee, items } = doc;
  const patch = (key, value) => setDoc((d) => ({ ...d, [key]: { ...d[key], ...value } }));
  const setItems = (next) => setDoc((d) => ({ ...d, items: next }));

  const submitItem = (item) => {
    const exists = items.some((x) => x.id === item.id);
    setItems(exists ? items.map((x) => (x.id === item.id ? item : x)) : [...items, item]);
    setEditing(null);
    notify(exists ? "Ítem actualizado." : "Ítem agregado.");
  };

  const remove = (id) => {
    const previous = items;
    setItems(items.filter((x) => x.id !== id));
    if (editing?.id === id) setEditing(null);
    notify("Ítem eliminado.", () => setItems(previous));
  };

  const duplicate = (index) => setItems(items.toSpliced(index + 1, 0, { ...items[index], id: uid() }));

  const move = (index, step) => {
    const to = index + step;
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    [next[index], next[to]] = [next[to], next[index]];
    setItems(next);
  };

  const sort = () => {
    const rank = (it) => (it.kind === "material" ? CATEGORIES.indexOf(it.type) : it.kind === "mano" ? 100 : 200);
    setItems([...items].sort((a, b) => rank(a) - rank(b) || a.desc.localeCompare(b.desc, "es")));
  };

  const addCatalog = (item) => {
    const { id, qty, ...rest } = item;
    setCatalog((list) => [...list.filter((c) => !(c.kind === rest.kind && c.desc === rest.desc)), { ...rest, id: uid() }]);
    notify("Guardado en el catálogo.");
  };

  const setExtra = (extra) => patch("client", { extra });

  return (
    <section className="editor">
      <Card title="Ítems">
        <ItemForm editing={editing} onSubmit={submitItem} onCancel={() => setEditing(null)} catalog={catalog} onCatalog={addCatalog} />

        {items.length > 0 && (
          <ul className="items">
            {items.map((it, i) => (
              <li key={it.id} className={editing?.id === it.id ? "editing" : ""}>
                <div className="item-head">
                  <span className={`tag ${it.kind}`}>{it.kind === "mano" ? "Mano de obra" : it.kind === "descuento" ? "Descuento" : it.type}</span>
                  <strong>
                    {it.kind === "descuento"
                      ? `− ${clp(info.totals.discounts.find((d) => d.id === it.id)?.amount)}`
                      : clp(lineTotal(it))}
                  </strong>
                </div>
                <p>{it.desc}</p>
                <div className="item-actions">
                  <button onClick={() => setEditing({ ...it })}>Editar</button>
                  <button onClick={() => duplicate(i)}>Duplicar</button>
                  <button className="danger" onClick={() => remove(it.id)}>Eliminar</button>
                  <span />
                  <button aria-label="Subir" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                  <button aria-label="Bajar" disabled={i === items.length - 1} onClick={() => move(i, 1)}>↓</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {items.length > 1 && <button className="btn" onClick={sort}>Ordenar por categoría</button>}
      </Card>

      <Card title="Boleta de honorarios">
        <Switch label="Sumar retención a la mano de obra" checked={fee.on} onChange={(on) => patch("fee", { on })} />
        {fee.on && (
          <>
            <div className="grid">
              <Field label="Retención (%)">
                <input type="number" min="0" max="99" step="0.01" value={fee.rate ?? info.rate}
                  onChange={(e) => patch("fee", { rate: e.target.value === "" ? null : Number(e.target.value) })} />
              </Field>
              <div className="field">
                <span>Cálculo</span>
                <button type="button" className="btn" onClick={() => patch("fee", { rate: null })}>
                  {fee.rate === null ? "Automático ✓" : "Volver a automático"}
                </button>
              </div>
            </div>
            <dl className="sums">
              <dt>Líquido mano de obra</dt><dd>{clp(info.totals.feeBase)}</dd>
              <dt>Retención {pct(info.rate)}</dt><dd>{clp(info.totals.feeExtra)}</dd>
              <dt>Boleta a emitir (bruto)</dt><dd>{clp(info.totals.feeGross)}</dd>
            </dl>
          </>
        )}
      </Card>

      <Card title="Cliente" open={false}>
        <div className="grid">
          <Field label="Nombre / Razón social" wide>
            <input value={client.name} onChange={(e) => patch("client", { name: e.target.value })} />
          </Field>
          {CLIENT_FIELDS.map(([key, label]) => (
            <div className="field wide" key={key}>
              <Switch label={label} checked={client.show[key]} onChange={(v) => patch("client", { show: { ...client.show, [key]: v } })} />
              {client.show[key] && <input aria-label={label} value={client[key]} onChange={(e) => patch("client", { [key]: e.target.value })} />}
            </div>
          ))}
        </div>
        {client.extra.map((x) => (
          <div className="extra" key={x.id}>
            <input aria-label="Nombre del dato" placeholder="Dato" value={x.label}
              onChange={(e) => setExtra(client.extra.map((y) => (y.id === x.id ? { ...y, label: e.target.value } : y)))} />
            <input aria-label="Valor del dato" placeholder="Valor" value={x.value}
              onChange={(e) => setExtra(client.extra.map((y) => (y.id === x.id ? { ...y, value: e.target.value } : y)))} />
            <button aria-label="Quitar dato" onClick={() => setExtra(client.extra.filter((y) => y.id !== x.id))}>✕</button>
          </div>
        ))}
        <button className="btn" onClick={() => setExtra([...client.extra, { id: uid(), label: "", value: "" }])}>+ Agregar dato</button>
      </Card>

      <Card title="Proyecto" open={false}>
        <div className="grid">
          {[["name", "Nombre / Referencia"], ["address", "Dirección de obra"], ["description", "Descripción breve"]].map(([key, label]) => (
            <Field label={label} wide key={key}>
              <input value={project[key]} onChange={(e) => patch("project", { [key]: e.target.value })} />
            </Field>
          ))}
        </div>
      </Card>

      <Card title="Documento" open={false}>
        <div className="grid">
          <Field label="N° presupuesto">
            <input value={meta.budgetNo} placeholder={info.number} onChange={(e) => patch("meta", { budgetNo: e.target.value })} />
          </Field>
          <Field label="Vigencia (días)">
            <input type="number" min="0" value={meta.validityDays} onChange={(e) => patch("meta", { validityDays: e.target.value })} />
          </Field>
          <Field label="Fecha">
            <input type="date" value={info.date} onChange={(e) => patch("meta", { date: e.target.value })} />
          </Field>
          <div className="field">
                <span>Fecha automática</span>
            <button type="button" className="btn" onClick={() => patch("meta", { date: "" })}>{meta.date ? "Usar hoy" : "Hoy ✓"}</button>
          </div>
        </div>
        <Switch label="Incluir portada" checked={meta.cover} onChange={(cover) => patch("meta", { cover })} />
        <Switch label="Mostrar la hora" checked={meta.showTime} onChange={(showTime) => patch("meta", { showTime })} />
      </Card>

      <Card title="Observaciones" open={false}>
        <textarea rows="5" maxLength="2000" aria-label="Observaciones" value={doc.notes}
          onChange={(e) => setDoc((d) => ({ ...d, notes: e.target.value }))}
          placeholder="Ej: Incluye suministro según disponibilidad." />
      </Card>
    </section>
  );
}
