import { compute, retentionRate } from "./calc.js";
import { isoDay } from "./format.js";

// Las claves de borrador y guardados son las de la versión anterior: nada se pierde.
export const KEYS = {
  draft: "fz_electrica_budget_draft_v2",
  archive: "fz_electrica_budget_archive_v2",
  catalog: "fz_electrica_catalog_v1"
};

export const CATEGORIES = ["Conductores", "Canalización", "Protecciones", "Tableros", "Iluminación", "Conectores", "Accesorios", "Consumibles", "Otros"];

export const uid = () => globalThis.crypto?.randomUUID?.() ?? `id_${Date.now()}_${Math.random().toString(16).slice(2)}`;

export const CLIENT_FIELDS = [
  ["rut", "RUT"],
  ["phone", "Teléfono"],
  ["email", "Email"],
  ["address", "Dirección"]
];

export const emptyDoc = () => ({
  meta: { budgetNo: "", date: "", validityDays: 7, savedId: "", showTime: false, time: "", cover: true },
  client: { name: "", rut: "", phone: "", email: "", address: "", show: { rut: true, phone: true, email: true, address: true }, extra: [] },
  project: { name: "", address: "", description: "" },
  fee: { on: true, rate: null },
  notes: "",
  items: []
});

export function normalize(input) {
  const base = emptyDoc();
  const meta = { ...base.meta, ...input?.meta };
  // Borradores antiguos: la fecha sale de cuando se completaron.
  if (!input?.meta?.date && input?.meta?.completedAt) meta.date = isoDay(new Date(input.meta.completedAt));
  // La numeración antigua incluía la hora (FZ-AAAA-MM-DD-HHmm).
  if (!input?.meta?.completedAt && /^FZ-\d{4}-\d\d-\d\d-\d{4}$/.test(meta.budgetNo)) meta.budgetNo = "";
  return {
    meta,
    client: {
      ...base.client,
      ...input?.client,
      show: { ...base.client.show, ...input?.client?.show },
      extra: Array.isArray(input?.client?.extra) ? input.client.extra : []
    },
    project: { ...base.project, ...input?.project },
    fee: { ...base.fee, ...input?.fee },
    notes: input?.notes ?? "",
    items: (Array.isArray(input?.items) ? input.items : []).map((it) => ({
      ...it,
      id: it.id || uid(),
      kind: it.kind || "material"
    }))
  };
}

export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function nextNumber(day, archive) {
  const prefix = `FZ-${day}-`;
  const used = archive
    .filter((e) => e.budgetNo?.startsWith(prefix))
    .map((e) => Number(e.budgetNo.slice(prefix.length)))
    .filter((n) => n < 100);
  return prefix + String(Math.max(0, ...used) + 1).padStart(2, "0");
}

// Valores que se muestran: los vacíos se calculan solos.
export function resolve(doc, archive) {
  const date = doc.meta.date || isoDay();
  const rate = doc.fee.rate ?? retentionRate(date);
  return {
    date,
    rate,
    number: doc.meta.budgetNo || nextNumber(date, archive),
    totals: compute(doc.items, { on: doc.fee.on, rate })
  };
}
