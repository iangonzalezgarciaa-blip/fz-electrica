/* Cálculos del presupuesto (sin DOM). */

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

// Retención de boleta de honorarios según año de emisión (Ley 21.133).
export function retentionRate(isoDate) {
  const year = Number(String(isoDate).slice(0, 4));
  if (year <= 2024) return 13.75;
  if (year === 2025) return 14.5;
  if (year === 2026) return 15.25;
  if (year === 2027) return 16;
  return 17;
}

export const lineTotal = (item) => Math.round(num(item.qty) * num(item.unitPrice));

export function compute(items, fee) {
  const base = { material: 0, mano: 0 };
  items.forEach((it) => {
    if (it.kind === "descuento") return;
    base[it.kind === "mano" ? "mano" : "material"] += lineTotal(it);
  });
  const subtotal = base.material + base.mano;
  const rest = { ...base };
  const discounts = [];
  const apply = (it) => {
    const scope = it.scope || "total";
    const available = scope === "total" ? rest.material + rest.mano : rest[scope];
    const wanted = it.mode === "pct"
      ? Math.round(available * Math.min(num(it.value), 100) / 100)
      : Math.round(num(it.value));
    const amount = Math.min(wanted, available);
    if (scope === "total") {
      const share = available ? amount * (rest.mano / available) : 0;
      rest.mano -= share;
      rest.material -= amount - share;
    } else {
      rest[scope] -= amount;
    }
    discounts.push({ id: it.id, amount });
  };
  const list = items.filter((it) => it.kind === "descuento");
  // Primero los descuentos de una sección y después los generales.
  list.filter((it) => (it.scope || "total") !== "total").forEach(apply);
  list.filter((it) => (it.scope || "total") === "total").forEach(apply);

  const discount = discounts.reduce((s, d) => s + d.amount, 0);
  const feeBase = Math.round(rest.mano);
  const rate = Number(fee && fee.rate) || 0;
  let feeExtra = 0;
  if (fee && fee.on && rate > 0 && rate < 100 && feeBase > 0) {
    // Sumada encima: líquido = bruto × (1 − tasa).
    feeExtra = Math.round(feeBase / (1 - rate / 100)) - feeBase;
  }
  return {
    material: base.material,
    mano: base.mano,
    subtotal,
    discounts,
    discount,
    feeBase,
    feeExtra,
    feeGross: feeBase + feeExtra,
    total: subtotal - discount + feeExtra
  };
}
