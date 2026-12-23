import { useLayoutEffect, useRef, useState } from "react";
import { CLIENT_FIELDS } from "../lib/store.js";
import { addDays, clockTime, clp, hostOf, longDate, pct, safeUrl } from "../lib/format.js";
import { lineTotal } from "../lib/calc.js";
import Signature from "./Signature.jsx";

const CONTACT = "+569 6581 6984 | felipe.ignacio.zagal@gmail.com";
const DISCLAIMER = "Los precios presupuestados pueden variar, siendo mayores o menores, según existencias o stock disponible en tiendas al momento de la compra y/o sujetos a cambios dependiendo de la fecha.";

const Bolt = () => (
  <span className="bolt"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M28 2 6 36h18l-6 26 40-42H38l6-18z" /></svg></span>
);

// Datos de cliente y proyecto que tienen contenido.
function partyGroups({ client, project }) {
  const clientRows = [
    ["Nombre", client.name],
    ...CLIENT_FIELDS.filter(([k]) => client.show[k]).map(([k, label]) => [label, client[k]]),
    ...client.extra.map((x) => [x.label, x.value])
  ];
  const projectRows = [["Referencia", project.name], ["Obra", project.address], ["Descripción", project.description]];
  return [["Cliente", clientRows], ["Proyecto", projectRows]]
    .map(([title, rows]) => [title, rows.filter(([, v]) => v?.trim())])
    .filter(([, rows]) => rows.length);
}

const PartyRow = ({ label, value }) => <p className="party-row">{label && <span>{label}: </span>}{value}</p>;

function Parties({ doc }) {
  const groups = partyGroups(doc);
  if (!groups.length) return null;
  return (
    <div className="parties">
      {groups.map(([title, rows]) => (
        <div className="party" key={title}>
          <h3>{title}</h3>
          {rows.map(([label, value], i) => <PartyRow key={i} label={label} value={value} />)}
        </div>
      ))}
    </div>
  );
}

const TableHead = () => (
  <div className="tr th"><span>#</span><span>Descripción</span><span>Cant.</span><span>Un.</span><span>P. unitario</span><span>Subtotal</span></div>
);

function Row({ item, n }) {
  const url = safeUrl(item.link);
  return (
    <div className="tr">
      <span>{n}</span>
      <span>
        <b>{item.desc}</b>
        {item.kind === "material" && <small>{item.type}</small>}
        {item.note && <small>Obs: {item.note}</small>}
        {url && <small><a href={url} target="_blank" rel="noopener noreferrer">Ver producto en {hostOf(url)}</a></small>}
      </span>
      <span>{String(item.qty).replace(".", ",")}</span>
      <span>{item.unit === "m2" ? "m²" : item.unit === "m3" ? "m³" : item.unit}</span>
      <span>{clp(item.unitPrice)}</span>
      <span>{clp(lineTotal(item))}</span>
    </div>
  );
}

// Bloques del detalle; cada uno se mide para repartirlos en hojas A4.
function buildBlocks(doc, info, partiesInDetail) {
  const blocks = [];
  const { totals } = info;
  // En el detalle van línea por línea, para que puedan seguir en otra hoja.
  if (partiesInDetail) partyGroups(doc).forEach(([title, rows]) => {
    blocks.push({ key: title, node: <h3 className="group">{title}</h3>, keep: true });
    rows.forEach(([label, value], i) => blocks.push({ key: `${title}-${i}`, node: <PartyRow label={label} value={value} /> }));
  });
  let n = 0;
  [["material", "Materiales"], ["mano", "Mano de obra"]].forEach(([kind, title]) => {
    const list = doc.items.filter((i) => i.kind === kind);
    if (!list.length) return;
    blocks.push({ key: kind, node: <h3 className="group">{title}</h3>, keep: true });
    list.forEach((item) => blocks.push({ key: item.id, row: true, node: <Row item={item} n={++n} /> }));
  });
  const discounts = doc.items.filter((i) => i.kind === "descuento");
  blocks.push({
    key: "totals",
    node: (
      <dl className="doc-totals">
        {totals.material > 0 && <><dt>Materiales</dt><dd>{clp(totals.material)}</dd></>}
        {totals.mano > 0 && <><dt>Mano de obra</dt><dd>{clp(totals.mano)}</dd></>}
        {discounts.map((d) => (
          <div className="line" key={d.id}>
            <dt>{d.desc}{d.mode === "pct" ? ` (${pct(d.value)})` : ""}</dt>
            <dd>− {clp(totals.discounts.find((x) => x.id === d.id)?.amount)}</dd>
          </div>
        ))}
        {totals.feeExtra > 0 && <><dt>Boleta de honorarios (retención {pct(info.rate)})</dt><dd>{clp(totals.feeExtra)}</dd></>}
        <div className="line grand"><dt>TOTAL</dt><dd>{clp(totals.total)}</dd></div>
      </dl>
    )
  });
  doc.notes.split("\n").forEach((line, i) => {
    if (!doc.notes.trim()) return;
    if (i === 0) blocks.push({ key: "notes-title", node: <h3 className="group">Observaciones</h3>, keep: true });
    blocks.push({ key: `note-${i}`, node: <p className="note">{line || "\u00a0"}</p> });
  });
  return blocks;
}

function paginate(blocks, heights, headHeight, limit) {
  const pages = [[]];
  let used = 0;
  let inTable = false;
  blocks.forEach((block, i) => {
    let head = block.row && !inTable ? headHeight : 0;
    // Un título no queda solo al final de la hoja.
    const next = block.keep && blocks[i + 1] ? heights[i + 1] + (blocks[i + 1].row ? headHeight : 0) : 0;
    if (used + head + heights[i] + next > limit && pages.at(-1).length) {
      pages.push([]);
      used = 0;
      head = block.row ? headHeight : 0;
    }
    if (head) pages.at(-1).push({ key: `head-${block.key}`, node: <TableHead /> });
    pages.at(-1).push(block);
    used += head + heights[i];
    inTable = Boolean(block.row);
  });
  return pages;
}

function Sheet({ info, number, total, children, bodyRef }) {
  return (
    <article className="sheet">
      <header className="sheet-head">
        <div className="logo"><Bolt /><div><strong>FZ ELECTRICA</strong><small>Presupuesto {info.number}</small></div></div>
        <small>{longDate(info.date)}</small>
      </header>
      <div className="sheet-body" ref={bodyRef}>{children}</div>
      <footer className="sheet-foot">
        <p><b>Contacto:</b> {CONTACT}</p>
        <p><b>Advertencia:</b> {DISCLAIMER}</p>
        {total > 1 && <p className="pageno">Página {number} de {total}</p>}
        {number === total && <Signature />}
      </footer>
    </article>
  );
}

function Cover({ doc, info, time, pages, parties, sheetRef }) {
  return (
    <article className="sheet cover" ref={sheetRef}>
      <header className="cover-head">
        <div className="logo big"><Bolt /><div><strong>FZ ELECTRICA</strong><small>Ingeniería &amp; Servicios Eléctricos</small></div></div>
        <div className="issuer"><small>Ingeniero Eléctrico</small><strong>Felipe Zagal</strong><small>{CONTACT}</small></div>
      </header>
      <section className="hero">
        <div>
          <h1>Propuesta de Presupuesto</h1>
          <p>Total</p>
          <strong>{clp(info.totals.total)}</strong>
        </div>
        <dl>
          <dt>N°</dt><dd>{info.number}</dd>
          <dt>Fecha</dt><dd>{longDate(info.date)}</dd>
          {time && <><dt>Hora</dt><dd>{time}</dd></>}
          <dt>Válido hasta</dt><dd>{longDate(addDays(info.date, doc.meta.validityDays))}</dd>
          <dt>Moneda</dt><dd>CLP</dd>
        </dl>
      </section>
      {parties && <Parties doc={doc} />}
      <p className="pageno">Página 1 de {pages}</p>
    </article>
  );
}

export default function Preview({ doc, info }) {
  // Si los datos no caben en la portada, pasan a la hoja siguiente.
  const [coverFits, setCoverFits] = useState(true);
  const blocks = buildBlocks(doc, info, !doc.meta.cover || !coverFits);
  const cover = useRef(null);
  const measure = useRef(null);
  const body = useRef(null);
  const wrap = useRef(null);
  const [layout, setLayout] = useState({ pages: null, key: "" });
  const [zoom, setZoom] = useState(1);
  const [fonts, setFonts] = useState(false);
  const time = doc.meta.showTime ? doc.meta.time || clockTime() : "";

  useLayoutEffect(() => { document.fonts?.ready.then(() => setFonts(true)); }, []);

  useLayoutEffect(() => {
    const fits = cover.current.scrollHeight <= cover.current.clientHeight + 1;
    if (fits !== coverFits) setCoverFits(fits);
    const nodes = [...measure.current.children];
    const headHeight = nodes[0].offsetHeight;
    const heights = nodes.slice(1).map((n) => n.offsetHeight);
    const limit = body.current.clientHeight;
    const key = JSON.stringify([headHeight, heights, limit, blocks.map((b) => b.key)]);
    if (key !== layout.key) setLayout({ key, pages: paginate(blocks, heights, headHeight, limit).map((p) => p.map((b) => b.key)) });
  });

  useLayoutEffect(() => {
    const fit = () => { const style = getComputedStyle(wrap.current); const w = wrap.current.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight); if (w > 0) setZoom(Math.min(1, w / 794)); };
    const observer = new ResizeObserver(fit);
    observer.observe(wrap.current);
    fit();
    return () => observer.disconnect();
  }, []);

  // El contenido siempre es el actual; del cálculo previo solo se usa el reparto.
  const byKey = new Map(blocks.map((b) => [b.key, b.node]));
  const pages = (layout.pages || [blocks.map((b) => b.key)]).map((keys) =>
    keys.map((key) => ({ key, node: key.startsWith("head-") ? <TableHead /> : byKey.get(key) }))
  );
  const total = pages.length + (doc.meta.cover ? 1 : 0);

  return (
    <section className="preview" ref={wrap} data-fonts={fonts}>
      <div className="sheets" style={{ zoom }}>
        {doc.meta.cover && <Cover doc={doc} info={info} time={time} pages={total} parties={coverFits} />}
        {pages.map((page, i) => (
          <Sheet key={i} info={info} number={i + 1 + (doc.meta.cover ? 1 : 0)} total={total}>
            {!doc.meta.cover && i === 0 && time && <p className="time">Hora: {time}</p>}
            {page.map((b) => <div className="block" key={b.key}>{b.node}</div>)}
          </Sheet>
        ))}
      </div>

      <div className="measure" aria-hidden="true">
        <Sheet info={info} number={2} total={2} bodyRef={body} />
        <Cover doc={doc} info={info} time={time} pages={2} parties sheetRef={cover} />
        <div className="measure-list" ref={measure}>
          <div className="block"><TableHead /></div>
          {blocks.map((b) => <div className="block" key={b.key}>{b.node}</div>)}
        </div>
      </div>
    </section>
  );
}
