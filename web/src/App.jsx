import { useEffect, useRef, useState } from "react";
import Editor from "./components/Editor.jsx";
import Preview from "./components/Preview.jsx";
import Saved from "./components/Saved.jsx";
import Signature from "./components/Signature.jsx";
import { KEYS, emptyDoc, normalize, read, write, resolve, uid } from "./lib/store.js";
import { clockTime } from "./lib/format.js";

export default function App() {
  const [doc, setDoc] = useState(() => normalize(read(KEYS.draft, null)));
  const [archive, setArchive] = useState(() => {
    const list = read(KEYS.archive, []);
    return Array.isArray(list) ? list : [];
  });
  const [catalog, setCatalog] = useState(() => read(KEYS.catalog, []));
  const [tab, setTab] = useState("edit");
  const [savedOpen, setSavedOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const timer = useRef();

  useEffect(() => { write(KEYS.draft, doc); }, [doc]);
  useEffect(() => { write(KEYS.archive, archive); }, [archive]);
  useEffect(() => { write(KEYS.catalog, catalog); }, [catalog]);

  const notify = (message, undo) => {
    clearTimeout(timer.current);
    setToast({ message, undo });
    timer.current = setTimeout(() => setToast(null), undo ? 7000 : 2500);
  };

  const info = resolve(doc, archive);

  // Guarda (o actualiza) el presupuesto y deja fijos su número y fecha.
  const save = () => {
    const id = doc.meta.savedId || uid();
    const saved = {
      ...doc,
      meta: { ...doc.meta, savedId: id, budgetNo: info.number, date: info.date },
      fee: { ...doc.fee, rate: info.rate }
    };
    setDoc({ ...saved, fee: doc.fee });
    setArchive((list) => [
      {
        id,
        budgetNo: info.number,
        createdAt: `${info.date}T12:00:00Z`,
        clientName: doc.client.name,
        projectName: doc.project.name,
        total: info.totals.total,
        payload: saved
      },
      ...list.filter((e) => e.id !== id)
    ].slice(0, 200));
  };

  const exportPdf = () => {
    if (!doc.items.length) return notify("Agrega al menos un ítem.");
    if (doc.meta.showTime) setDoc((d) => ({ ...d, meta: { ...d.meta, time: clockTime() } }));
    save();
    // El título de la página es el nombre sugerido del PDF.
    const title = document.title;
    document.title = [info.number, doc.client.name].filter(Boolean).join(" ").replace(/[\\/:*?"<>|]/g, "-");
    setTimeout(() => {
      window.print();
      document.title = title;
    }, 150);
  };

  const startNew = () => {
    const previous = doc;
    setDoc(emptyDoc());
    notify("Presupuesto nuevo.", () => setDoc(previous));
  };

  return (
    <>
      <header className="topbar">
        <div className="logo">
          <span className="bolt"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M28 2 6 36h18l-6 26 40-42H38l6-18z" /></svg></span>
          <strong>FZ ELECTRICA</strong>
        </div>
        <div className="actions">
          <button className="btn ghost" onClick={startNew}>Nuevo</button>
          <button className="btn ghost" onClick={() => setSavedOpen(true)}>Guardados</button>
          <button className="btn ghost" onClick={() => { save(); notify("Presupuesto guardado."); }}>Guardar</button>
          <button className="btn solid" onClick={exportPdf}>Exportar PDF</button>
        </div>
      </header>

      <nav className="tabs">
        <button className={tab === "edit" ? "on" : ""} onClick={() => setTab("edit")}>Editar</button>
        <button className={tab === "view" ? "on" : ""} onClick={() => setTab("view")}>Vista previa</button>
      </nav>

      <main className={`layout show-${tab}`}>
        <Editor doc={doc} setDoc={setDoc} info={info} catalog={catalog} setCatalog={setCatalog} notify={notify} />
        <Preview doc={doc} info={info} />
      </main>

      <footer className="app-foot"><Signature /></footer>

      {savedOpen && (
        <Saved
          doc={doc}
          archive={archive}
          setArchive={setArchive}
          catalog={catalog}
          setCatalog={setCatalog}
          onLoad={(d) => { setDoc(d); setSavedOpen(false); }}
          onClose={() => setSavedOpen(false)}
          notify={notify}
        />
      )}

      {toast && (
        <div className="toast" role="status">
          {toast.message}
          {toast.undo && <button onClick={() => { toast.undo(); setToast(null); }}>Deshacer</button>}
        </div>
      )}
    </>
  );
}
