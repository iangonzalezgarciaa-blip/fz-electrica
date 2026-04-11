(() => {
  "use strict";

  const $ = (sel) => document.querySelector(sel);

  let items = [];
  let editingId = null;

  function formatCLP(n) {
    return new Intl.NumberFormat("es-CL", {
      style: "currency",
      currency: "CLP",
      maximumFractionDigits: 0
    }).format(n || 0);
  }

  function uid() {
    return Date.now() + "_" + Math.random().toString(16).slice(2);
  }

  function render() {
    const tbody = $("#itemsTbody");
    const empty = $("#emptyState");

    tbody.innerHTML = "";

    if (!items.length) {
      empty.style.display = "block";
      $("#viewTotal").textContent = "CLP $0";
      return;
    }

    empty.style.display = "none";

    let total = 0;

    items.forEach((it, i) => {
      const subtotal = it.qty * it.price;
      total += subtotal;

      const tr = document.createElement("tr");

      tr.innerHTML = `
        <td>${i + 1}</td>
        <td>${it.type}</td>
        <td>${it.desc}</td>
        <td>${it.qty}</td>
        <td>${it.unit}</td>
        <td>${formatCLP(it.price)}</td>
        <td>${formatCLP(subtotal)}</td>
        <td class="screen-only">
          <button data-edit="${it.id}">Editar</button>
          <button data-del="${it.id}">X</button>
        </td>
      `;

      tbody.appendChild(tr);
    });

    $("#viewTotal").textContent = formatCLP(total);

    document.querySelectorAll("[data-del]").forEach(btn => {
      btn.onclick = () => {
        items = items.filter(x => x.id !== btn.dataset.del);
        render();
      };
    });

    document.querySelectorAll("[data-edit]").forEach(btn => {
      btn.onclick = () => {
        const it = items.find(x => x.id === btn.dataset.edit);
        if (!it) return;

        editingId = it.id;
        $("#fType").value = it.type;
        $("#fUnit").value = it.unit;
        $("#fDesc").value = it.desc;
        $("#fQty").value = it.qty;
        $("#fUnitPrice").value = it.price;
      };
    });
  }

  function addItem(e) {
    e.preventDefault();

    const type = $("#fType").value;
    const unit = $("#fUnit").value;
    const desc = $("#fDesc").value;
    const qty = Number($("#fQty").value);
    const price = Number($("#fUnitPrice").value);

    if (!type || !desc || !qty || !price) return;

    if (editingId) {
      const i = items.findIndex(x => x.id === editingId);
      items[i] = { ...items[i], type, unit, desc, qty, price };
      editingId = null;
    } else {
      items.push({ id: uid(), type, unit, desc, qty, price });
    }

    e.target.reset();
    render();
  }

  function sortItems() {
    items.sort((a, b) => a.type.localeCompare(b.type));
    render();
  }

  function clearItems() {
    items = [];
    render();
  }

  function complete() {
    alert("Informe listo para PDF");
    window.print();
  }

  function init() {
    $("#itemForm").addEventListener("submit", addItem);
    $("#btnSort").onclick = sortItems;
    $("#btnClearItems").onclick = clearItems;
    $("#btnComplete").onclick = complete;
    $("#btnPrint").onclick = () => window.print();
  }

  document.addEventListener("DOMContentLoaded", init);
})();