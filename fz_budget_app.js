(() => {
  "use strict";

  const STORAGE = {
    draft: "fz_electrica_budget_draft_v2",
    archive: "fz_electrica_budget_archive_v2"
  };

  const TYPE_ORDER = [
    "Conductores",
    "Canalización",
    "Protecciones",
    "Tableros",
    "Iluminación",
    "Conectores",
    "Accesorios",
    "Consumibles",
    "Otros"
  ];

  const $ = (sel, root = document) => root.querySelector(sel);

  const DEFAULT_STATE = () => ({
    meta: {
      budgetNo: "",
      validityDays: 7,
      createdAt: null,
      completedAt: null,
      timeZone: "America/Santiago",
      locale: "es-CL",
      currency: "CLP"
    },
    client: {
      name: "",
      rut: "",
      phone: "",
      email: "",
      address: ""
    },
    project: {
      name: "",
      address: "",
      description: ""
    },
    notes: "",
    items: [],
    ui: {
      mode: "edit",
      editingItemId: null
    }
  });

  let state = DEFAULT_STATE();

  function toast(message) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => el.classList.remove("show"), 2400);
  }

  function safeParseJSON(raw, fallback) {
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function uid() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return `id_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  }

  function formatCLP(value) {
    const n = Number(value) || 0;
    return new Intl.NumberFormat(state.meta.locale, {
      style: "currency",
      currency: state.meta.currency,
      maximumFractionDigits: 0
    }).format(Math.round(n));
  }

  function formatDateTime(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat(state.meta.locale, {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: state.meta.timeZone
    }).format(d);
  }

  function budgetNoSuggested(now = new Date()) {
    const parts = new Intl.DateTimeFormat("sv-SE", {
      timeZone: state.meta.timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).formatToParts(now).reduce((acc, p) => {
      acc[p.type] = p.value;
      return acc;
    }, {});
    return `FZ-${parts.year}-${parts.month}-${parts.day}-${parts.hour}${parts.minute}`;
  }

  function normalizeState(input) {
    const base = DEFAULT_STATE();
    const merged = {
      ...base,
      ...input,
      meta: { ...base.meta, ...(input?.meta || {}) },
      client: { ...base.client, ...(input?.client || {}) },
      project: { ...base.project, ...(input?.project || {}) },
      ui: { ...base.ui, ...(input?.ui || {}) },
      items: Array.isArray(input?.items) ? input.items : []
    };

    if (!merged.meta.createdAt) merged.meta.createdAt = new Date().toISOString();
    if (!merged.meta.budgetNo) merged.meta.budgetNo = budgetNoSuggested(new Date());

    return merged;
  }

  function getPath(obj, path) {
    return path.split(".").reduce((acc, key) => acc?.[key], obj);
  }

  function setPath(obj, path, value) {
    const keys = path.split(".");
    let ref = obj;
    for (let i = 0; i < keys.length - 1; i += 1) {
      ref = ref[keys[i]];
      if (!ref) return;
    }
    ref[keys[keys.length - 1]] = value;
  }

  function itemSubtotal(item) {
    return (Number(item.qty) || 0) * (Number(item.unitPrice) || 0);
  }

  function computeTotal(items) {
    return items.reduce((sum, item) => sum + itemSubtotal(item), 0);
  }

  function persistSilent() {
    try {
      localStorage.setItem(STORAGE.draft, JSON.stringify(state));
    } catch {}
  }

  function persistDraft() {
    try {
      localStorage.setItem(STORAGE.draft, JSON.stringify(state));
      toast("Borrador guardado.");
    } catch {
      toast("No se pudo guardar el borrador.");
    }
  }

  function loadDraft() {
    const raw = localStorage.getItem(STORAGE.draft);
    if (!raw) return false;
    const parsed = safeParseJSON(raw, null);
    if (!parsed) return false;
    state = normalizeState(parsed);
    return true;
  }

  function getArchive() {
    const raw = localStorage.getItem(STORAGE.archive);
    const parsed = safeParseJSON(raw, []);
    return Array.isArray(parsed) ? parsed : [];
  }

  function setArchive(archive) {
    localStorage.setItem(STORAGE.archive, JSON.stringify(archive));
  }

  function saveSnapshot() {
    const archive = getArchive();
    archive.unshift({
      id: uid(),
      budgetNo: state.meta.budgetNo,
      createdAt: state.meta.createdAt,
      completedAt: state.meta.completedAt,
      clientName: state.client.name,
      projectName: state.project.name,
      total: computeTotal(state.items),
      payload: state
    });

    if (archive.length > 20) archive.length = 20;
    setArchive(archive);
  }

  function setMode(mode) {
    state.ui.mode = mode;
    document.body.setAttribute("data-mode", mode);

    const modePill = $("#modePill");
    if (modePill) {
      modePill.textContent = mode === "locked" ? "Modo: Listo para PDF" : "Modo: Edición";
    }

    const btnEdit = $("#btnEdit");
    if (btnEdit) btnEdit.disabled = mode !== "locked";
  }

  function bindDocumentInputs() {
    document.querySelectorAll("[data-bind]").forEach((input) => {
      const path = input.getAttribute("data-bind");
      input.value = getPath(state, path) ?? "";

      input.oninput = () => {
        setPath(state, path, input.value);
        renderMeta();
        persistSilent();
      };
    });
  }

  function renderMeta() {
    const issueDate = state.meta.completedAt || state.meta.createdAt;
    const clientLabel = state.client.name || "—";
    const projectLabel = state.project.name || "—";

    const assignments = {
      "#viewBudgetNo": state.meta.budgetNo || "—",
      "#viewBudgetNo2": state.meta.budgetNo || "—",
      "#viewIssueDate": formatDateTime(issueDate),
      "#viewIssueDate2": formatDateTime(issueDate),
      "#viewValidityDays": String(state.meta.validityDays || 7),
      "#viewGeneratedAt": formatDateTime(state.meta.createdAt),
      "#viewCompletedAt": state.meta.completedAt ? formatDateTime(state.meta.completedAt) : "—",
      "#viewClientLine": `Cliente: ${clientLabel}`,
      "#viewClientLineDetails": `Cliente: ${clientLabel}`,
      "#viewClientLineCover": clientLabel,
      "#viewProjectLine": `Proyecto: ${projectLabel}`,
      "#viewProjectLineDetails": `Proyecto: ${projectLabel}`,
      "#viewProjectLineCover": projectLabel
    };

    Object.entries(assignments).forEach(([selector, value]) => {
      const el = $(selector);
      if (el) el.textContent = value;
    });
  }

  function clearItemForm() {
    $("#itemForm").reset();
    state.ui.editingItemId = null;
    $("#btnAddItem").textContent = "Agregar ítem";
    $("#btnCancelEdit").hidden = true;
  }

  function startEditItem(id) {
    const item = state.items.find((x) => x.id === id);
    if (!item) return;

    state.ui.editingItemId = id;
    $("#fType").value = item.type;
    $("#fUnit").value = item.unit;
    $("#fDesc").value = item.desc;
    $("#fQty").value = item.qty;
    $("#fUnitPrice").value = item.unitPrice;

    $("#btnAddItem").textContent = "Guardar cambios";
    $("#btnCancelEdit").hidden = false;
    toast("Editando ítem.");
  }

  function removeItem(id) {
    state.items = state.items.filter((x) => x.id !== id);
    persistSilent();
    renderItems();
    toast("Ítem eliminado.");
  }

  function duplicateItem(id) {
    const item = state.items.find((x) => x.id === id);
    if (!item) return;

    state.items.push({
      ...item,
      id: uid()
    });

    persistSilent();
    renderItems();
    toast("Ítem duplicado.");
  }

  function createActionButton(label, action, id, extraClass = "") {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `action-link ${extraClass}`.trim();
    btn.textContent = label;
    btn.dataset.action = action;
    btn.dataset.id = id;
    return btn;
  }

  function renderItems() {
    const tbody = $("#itemsTbody");
    const empty = $("#emptyState");
    tbody.innerHTML = "";

    if (!state.items.length) {
      empty.style.display = "block";
      $("#viewTotal").textContent = formatCLP(0);
      return;
    }

    empty.style.display = "none";

    state.items.forEach((item, index) => {
      const tr = document.createElement("tr");
      const subtotal = itemSubtotal(item);

      const values = [
        { text: String(index + 1), className: "col-n" },
        { text: item.type, className: "col-type" },
        { text: item.desc, className: "" },
        { text: String(item.qty), className: "col-qty right" },
        { text: item.unit, className: "col-unit center" },
        { text: formatCLP(item.unitPrice), className: "col-money right" },
        { text: formatCLP(subtotal), className: "col-money right" }
      ];

      values.forEach((cellData) => {
        const td = document.createElement("td");
        td.textContent = cellData.text;
        if (cellData.className) td.className = cellData.className;
        tr.appendChild(td);
      });

      const actionTd = document.createElement("td");
      actionTd.className = "col-actions screen-only";

      const actionWrap = document.createElement("div");
      actionWrap.className = "row-actions";

      actionWrap.appendChild(createActionButton("Editar", "edit", item.id));
      actionWrap.appendChild(createActionButton("Duplicar", "dup", item.id));
      actionWrap.appendChild(createActionButton("Eliminar", "del", item.id, "danger"));

      actionTd.appendChild(actionWrap);
      tr.appendChild(actionTd);

      tbody.appendChild(tr);
    });

    tbody.querySelectorAll("[data-action]").forEach((btn) => {
      btn.onclick = () => {
        const { action, id } = btn.dataset;
        if (action === "edit") startEditItem(id);
        if (action === "dup") duplicateItem(id);
        if (action === "del") removeItem(id);
      };
    });

    $("#viewTotal").textContent = formatCLP(computeTotal(state.items));
  }

  function addOrUpdateItem(event) {
    event.preventDefault();

    const type = $("#fType").value;
    const unit = $("#fUnit").value;
    const desc = $("#fDesc").value.trim();
    const qty = Number($("#fQty").value);
    const unitPrice = Number($("#fUnitPrice").value);

    if (!type || !desc || !Number.isFinite(qty) || !Number.isFinite(unitPrice) || qty <= 0 || unitPrice < 0) {
      toast("Completa correctamente todos los campos del ítem.");
      return;
    }

    if (state.ui.editingItemId) {
      const idx = state.items.findIndex((x) => x.id === state.ui.editingItemId);
      if (idx >= 0) {
        state.items[idx] = {
          ...state.items[idx],
          type,
          unit,
          desc,
          qty,
          unitPrice: Math.round(unitPrice)
        };
      }
      toast("Ítem actualizado.");
    } else {
      state.items.push({
        id: uid(),
        type,
        unit,
        desc,
        qty,
        unitPrice: Math.round(unitPrice)
      });
      toast("Ítem agregado.");
    }

    clearItemForm();
    persistSilent();
    renderItems();
  }

  function sortItemsLogical() {
    const rank = new Map(TYPE_ORDER.map((type, idx) => [type, idx]));
    state.items.sort((a, b) => {
      const aRank = rank.has(a.type) ? rank.get(a.type) : 999;
      const bRank = rank.has(b.type) ? rank.get(b.type) : 999;
      if (aRank !== bRank) return aRank - bRank;
      return String(a.desc).localeCompare(String(b.desc), state.meta.locale, { sensitivity: "base" });
    });

    persistSilent();
    renderItems();
    toast("Materiales ordenados.");
  }

  function clearItems() {
    state.items = [];
    clearItemForm();
    persistSilent();
    renderItems();
    toast("Materiales vaciados.");
  }

  function completeReport() {
    if (!state.items.length) {
      toast("Agrega al menos un material antes de completar.");
      return;
    }

    sortItemsLogical();
    state.meta.completedAt = new Date().toISOString();
    if (!state.meta.budgetNo) state.meta.budgetNo = budgetNoSuggested(new Date());

    setMode("locked");
    renderMeta();
    renderItems();
    saveSnapshot();
    persistSilent();
    toast("Informe completado. Listo para PDF.");
  }

  function enableEdit() {
    state.meta.completedAt = null;
    setMode("edit");
    renderMeta();
    persistSilent();
    toast("Modo edición activado.");
  }

  function renderSavedList() {
    const list = $("#savedList");
    list.innerHTML = "";

    const archive = getArchive();
    if (!archive.length) {
      const empty = document.createElement("div");
      empty.className = "muted";
      empty.textContent = "No hay presupuestos guardados aún.";
      list.appendChild(empty);
      return;
    }

    archive.forEach((entry) => {
      const wrap = document.createElement("div");
      wrap.className = "saved-item";

      const left = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = entry.budgetNo || "Sin N°";

      const s1 = document.createElement("small");
      s1.textContent = `Fecha: ${formatDateTime(entry.completedAt || entry.createdAt)}`;

      const s2 = document.createElement("small");
      s2.textContent = `Cliente: ${entry.clientName || "—"} • Proyecto: ${entry.projectName || "—"}`;

      const s3 = document.createElement("small");
      s3.textContent = `Total: ${formatCLP(entry.total || 0)}`;

      left.append(title, s1, s2, s3);

      const right = document.createElement("div");
      right.className = "saved-actions";

      const loadBtn = document.createElement("button");
      loadBtn.type = "button";
      loadBtn.className = "btn btn-primary";
      loadBtn.textContent = "Cargar";
      loadBtn.onclick = () => {
        state = normalizeState(entry.payload);
        setMode(state.meta.completedAt ? "locked" : "edit");
        bindDocumentInputs();
        renderMeta();
        renderItems();
        closeSavedModal();
        toast("Presupuesto cargado.");
      };

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-primary";
      delBtn.textContent = "Eliminar";
      delBtn.onclick = () => {
        const filtered = getArchive().filter((x) => x.id !== entry.id);
        setArchive(filtered);
        renderSavedList();
        toast("Guardado eliminado.");
      };

      right.append(loadBtn, delBtn);
      wrap.append(left, right);
      list.appendChild(wrap);
    });
  }

  function openSavedModal() {
    const modal = $("#savedModal");
    modal.setAttribute("aria-hidden", "false");
    renderSavedList();
  }

  function closeSavedModal() {
    const modal = $("#savedModal");
    modal.setAttribute("aria-hidden", "true");
  }

  function exportJSON() {
    const payload = {
      exportedAt: new Date().toISOString(),
      budget: state
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `${(state.meta.budgetNo || "presupuesto").replaceAll(" ", "_")}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();

    setTimeout(() => URL.revokeObjectURL(url), 500);
    toast("JSON exportado.");
  }

  async function importJSON(file) {
    try {
      const text = await file.text();
      const parsed = safeParseJSON(text, null);
      if (!parsed?.budget) {
        toast("JSON inválido.");
        return;
      }

      state = normalizeState(parsed.budget);
      setMode(state.meta.completedAt ? "locked" : "edit");
      bindDocumentInputs();
      renderMeta();
      renderItems();
      persistSilent();
      closeSavedModal();
      toast("JSON importado.");
    } catch {
      toast("No se pudo importar el archivo.");
    }
  }

  function createNewBudget() {
    state = normalizeState(DEFAULT_STATE());
    setMode("edit");
    bindDocumentInputs();
    renderMeta();
    renderItems();
    clearItemForm();
    persistSilent();
    toast("Nuevo presupuesto creado.");
  }

  function initModalControls() {
    document.querySelectorAll("[data-close='true']").forEach((el) => {
      el.addEventListener("click", closeSavedModal);
    });

    $("#btnExportJson").addEventListener("click", exportJSON);

    $("#importJsonFile").addEventListener("change", (event) => {
      const file = event.target.files?.[0];
      if (file) importJSON(file);
      event.target.value = "";
    });
  }

  function init() {
    loadDraft();
    state = normalizeState(state);

    setMode(state.ui.mode === "locked" ? "locked" : "edit");
    bindDocumentInputs();
    renderMeta();
    renderItems();

    $("#itemForm").addEventListener("submit", addOrUpdateItem);
    $("#btnCancelEdit").addEventListener("click", () => {
      clearItemForm();
      toast("Edición cancelada.");
    });

    $("#btnSort").addEventListener("click", sortItemsLogical);
    $("#btnClearItems").addEventListener("click", clearItems);
    $("#btnSaveDraft").addEventListener("click", persistDraft);
    $("#btnNew").addEventListener("click", createNewBudget);
    $("#btnComplete").addEventListener("click", completeReport);
    $("#btnEdit").addEventListener("click", enableEdit);
    $("#btnPrint").addEventListener("click", () => {
      if (state.ui.mode !== "locked" && state.items.length) {
        completeReport();
      }
      window.print();
    });
    $("#btnOpenSaved").addEventListener("click", openSavedModal);

    initModalControls();
  }

  document.addEventListener("DOMContentLoaded", init);
})();