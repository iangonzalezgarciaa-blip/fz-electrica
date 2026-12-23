import { KEYS, normalize, uid } from "../lib/store.js";
import { clp, isoDay, longDate } from "../lib/format.js";

export default function Saved({ doc, archive, setArchive, catalog, setCatalog, onLoad, onClose, notify }) {
  const open = (entry, asCopy) => {
    const loaded = normalize(entry.payload);
    loaded.meta.savedId = asCopy ? "" : entry.id;
    if (asCopy) Object.assign(loaded.meta, { budgetNo: "", date: "", time: "" });
    else loaded.meta.budgetNo ||= entry.budgetNo;
    if (asCopy) loaded.fee.rate = null;
    onLoad(loaded);
  };

  const remove = (id) => {
    const previous = archive;
    setArchive(archive.filter((e) => e.id !== id));
    notify("Guardado eliminado.", () => setArchive(previous));
  };

  const backup = () => {
    const data = { exportedAt: new Date().toISOString(), budget: doc, archive, catalog };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `respaldo-fz-${isoDay()}.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  };

  // Suma lo del respaldo a lo que ya hay; no borra nada.
  const restore = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data?.budget) throw new Error();
      const merge = (mine, theirs = []) => [...mine, ...theirs.filter((t) => !mine.some((m) => m.id === t.id))];
      if (data.archive) setArchive(merge(archive, data.archive));
      if (data.catalog) setCatalog(merge(catalog, data.catalog));
      onLoad(normalize(data.budget));
      notify("Respaldo importado.");
    } catch {
      notify("Ese archivo no es un respaldo válido.");
    }
  };

  return (
    <div className="modal" role="dialog" aria-label="Presupuestos guardados" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="panel">
        <header><h2>Guardados</h2><button className="btn" onClick={onClose}>Cerrar</button></header>
        <ul>
          {!archive.length && <li className="muted">Aún no hay presupuestos guardados.</li>}
          {archive.map((e) => (
            <li key={e.id}>
              <div>
                <strong>{e.budgetNo}</strong>
                <small>{e.clientName || "Sin cliente"} · {e.projectName || "Sin proyecto"}</small>
                <small>{longDate(isoDay(new Date(e.completedAt || e.createdAt || Date.now())))} · {clp(e.total)}</small>
              </div>
              <div className="row">
                <button className="btn" onClick={() => open(e, false)}>Abrir</button>
                <button className="btn" onClick={() => open(e, true)}>Usar como base</button>
                <button className="btn danger" onClick={() => remove(e.id)}>Eliminar</button>
              </div>
            </li>
          ))}
        </ul>
        <footer>
          <button className="btn" onClick={backup}>Exportar respaldo</button>
          <label className="btn">Importar respaldo<input type="file" accept="application/json" hidden onChange={restore} /></label>
        </footer>
      </div>
    </div>
  );
}
