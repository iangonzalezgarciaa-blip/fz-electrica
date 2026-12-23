import test from "node:test";
import assert from "node:assert";
import * as C from "../web/src/lib/calc.js";
const mano = { kind: "mano", qty: 1, unitPrice: 100000 }, mat = { qty: 2, unitPrice: 5000 };
test("boleta sumada encima", () => assert.strictEqual(C.compute([mano], { on: true, rate: 15.25 }).total, 117994));
test("boleta solo sobre mano de obra", () => assert.strictEqual(C.compute([mano, mat], { on: true, rate: 15.25 }).total, 127994));
test("boleta apagada", () => assert.strictEqual(C.compute([mano, mat], { on: false, rate: 15.25 }).total, 110000));
test("descuento % mano de obra", () => {
  const r = C.compute([mano, mat, { kind: "descuento", mode: "pct", value: 10, scope: "mano" }], { on: true, rate: 15.25 });
  assert.strictEqual(r.discount, 10000); assert.strictEqual(r.feeBase, 90000);
});
test("descuento general reparte", () => {
  const r = C.compute([mano, mat, { kind: "descuento", mode: "amount", value: 11000 }], { on: false });
  assert.strictEqual(r.total, 99000); assert.strictEqual(r.feeBase, 90000);
});
test("descuento no deja negativo", () => assert.strictEqual(C.compute([mat, { kind: "descuento", mode: "amount", value: 999999 }]).total, 0));
test("tasa por año", () => {
  assert.strictEqual(C.retentionRate("2026-12-31"), 15.25);
  assert.strictEqual(C.retentionRate("2027-01-01"), 16);
  assert.strictEqual(C.retentionRate("2028-03-01"), 17);
});
