(function () {
  const STORAGE_KEY = "rifa_navidena_data_v1";
  let state = { min: 1, max: 999, tickets: {} };
  let currentFilter = "all";
  let selectedNumber = null;
  let deferredPrompt = null;

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          state.min = Number(parsed.min) >= 0 ? Number(parsed.min) : 1;
          state.max = Number(parsed.max) >= state.min ? Number(parsed.max) : 999;
          state.tickets = parsed.tickets || {};
        }
      }
      document.getElementById("saveStatus").textContent = "Guardado automático activo";
    } catch (e) {
      document.getElementById("saveStatus").textContent = "Modo sin almacenamiento local";
    }
  }

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      const now = new Date();
      const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      document.getElementById("saveStatus").textContent = "✅ Guardado (" + time + ")";
    } catch (e) {
      document.getElementById("saveStatus").textContent = "⚠️ Error al guardar";
    }
  }

  function formatTicket(num) {
    const digits = Math.max(3, String(state.max).length);
    return String(num).padStart(digits, "0");
  }

  function render() {
    const grid = document.getElementById("ticketsGrid");
    const query = document.getElementById("searchInput").value.trim().toLowerCase();
    const total = state.max - state.min + 1;
    let soldCount = 0;

    for (let i = state.min; i <= state.max; i++) {
      if (state.tickets[i]) soldCount++;
    }

    document.getElementById("statTotal").textContent = total;
    document.getElementById("statSold").textContent = soldCount;
    document.getElementById("statFree").textContent = total - soldCount;

    const fragment = document.createDocumentFragment();

    for (let i = state.min; i <= state.max; i++) {
      const formatted = formatTicket(i);
      const owner = state.tickets[i] || "";
      const isSold = owner.length > 0;

      if (currentFilter === "free" && isSold) continue;
      if (currentFilter === "sold" && !isSold) continue;

      if (query) {
        const matchNum = formatted.includes(query) || String(i).includes(query);
        const matchName = owner.toLowerCase().includes(query);
        if (!matchNum && !matchName) continue;
      }

      const card = document.createElement("div");
      card.className = "ticket " + (isSold ? "sold" : "free");
      card.dataset.num = i;

      const numEl = document.createElement("div");
      numEl.className = "ticket-num";
      numEl.textContent = formatted;

      const nameEl = document.createElement("div");
      nameEl.className = "ticket-name";
      nameEl.textContent = isSold ? owner : "+ Disponible";

      card.appendChild(numEl);
      card.appendChild(nameEl);
      fragment.appendChild(card);
    }

    grid.innerHTML = "";
    grid.appendChild(fragment);
  }

  document.getElementById("ticketsGrid").addEventListener("click", function (e) {
    const card = e.target.closest(".ticket");
    if (!card) return;
    selectedNumber = Number(card.dataset.num);
    document.getElementById("modalSingleTitle").textContent = "🎟️ Boleto #" + formatTicket(selectedNumber);
    const input = document.getElementById("inputSingleName");
    input.value = state.tickets[selectedNumber] || "";
    document.getElementById("modalSingle").classList.add("open");
    setTimeout(function () { input.focus(); }, 50);
  });

  function saveSingleTicket() {
    if (selectedNumber === null) return;
    const val = document.getElementById("inputSingleName").value.trim();
    if (val) state.tickets[selectedNumber] = val;
    else delete state.tickets[selectedNumber];
    saveData();
    render();
    document.getElementById("modalSingle").classList.remove("open");
  }

  document.getElementById("btnSaveSingle").addEventListener("click", saveSingleTicket);
  document.getElementById("inputSingleName").addEventListener("keydown", function (e) {
    if (e.key === "Enter") saveSingleTicket();
  });

  document.getElementById("btnClearSingle").addEventListener("click", function () {
    if (selectedNumber === null) return;
    delete state.tickets[selectedNumber];
    saveData();
    render();
    document.getElementById("modalSingle").classList.remove("open");
  });

  document.getElementById("btnCloseSingle").addEventListener("click", function () {
    document.getElementById("modalSingle").classList.remove("open");
  });

  document.getElementById("searchInput").addEventListener("input", render);

  document.querySelectorAll(".tab-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll(".tab-btn").forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");
      currentFilter = btn.dataset.filter;
      render();
    });
  });

  document.getElementById("btnOpenBulk").addEventListener("click", function () {
    document.getElementById("inputBulkName").value = "";
    document.getElementById("inputBulkNumbers").value = "";
    document.getElementById("modalBulk").classList.add("open");
  });

  document.getElementById("btnCloseBulk").addEventListener("click", function () {
    document.getElementById("modalBulk").classList.remove("open");
  });

  document.getElementById("btnSaveBulk").addEventListener("click", function () {
    const name = document.getElementById("inputBulkName").value.trim();
    const rawNums = document.getElementById("inputBulkNumbers").value.trim();
    if (!name || !rawNums) {
      alert("Escribe el nombre y al menos un número.");
      return;
    }
    const parts = rawNums.split(",");
    let count = 0;
    parts.forEach(function (part) {
      part = part.trim();
      if (part.includes("-")) {
        const range = part.split("-");
        const start = parseInt(range[0], 10);
        const end = parseInt(range[1], 10);
        if (!isNaN(start) && !isNaN(end)) {
          const from = Math.max(state.min, Math.min(start, end));
          const to = Math.min(state.max, Math.max(start, end));
          for (let n = from; n <= to; n++) {
            state.tickets[n] = name;
            count++;
          }
        }
      } else {
        const n = parseInt(part, 10);
        if (!isNaN(n) && n >= state.min && n <= state.max) {
          state.tickets[n] = name;
          count++;
        }
      }
    });
    if (count > 0) {
      saveData();
      render();
      document.getElementById("modalBulk").classList.remove("open");
    } else {
      alert("Números fuera de rango.");
    }
  });

  document.getElementById("btnOpenConfig").addEventListener("click", function () {
    document.getElementById("inputMinNum").value = state.min;
    document.getElementById("inputMaxNum").value = state.max;
    document.getElementById("modalConfig").classList.add("open");
  });

  document.getElementById("btnCloseConfig").addEventListener("click", function () {
    document.getElementById("modalConfig").classList.remove("open");
  });

  document.getElementById("btnSaveConfig").addEventListener("click", function () {
    const newMin = parseInt(document.getElementById("inputMinNum").value, 10);
    const newMax = parseInt(document.getElementById("inputMaxNum").value, 10);
    if (isNaN(newMin) || isNaN(newMax) || newMin < 0 || newMax <= newMin || newMax > 9999) {
      alert("Ingresa un rango válido.");
      return;
    }
    state.min = newMin;
    state.max = newMax;
    saveData();
    render();
    document.getElementById("modalConfig").classList.remove("open");
  });

  document.getElementById("btnResetAll").addEventListener("click", function () {
    if (confirm("¿Borrar TODOS los nombres anotados?")) {
      state.tickets = {};
      saveData();
      render();
      document.getElementById("modalConfig").classList.remove("open");
    }
  });

  document.getElementById("btnExportCSV").addEventListener("click", function () {
    let csv = "Boleto,Participante,Estado\n";
    for (let i = state.min; i <= state.max; i++) {
      const owner = state.tickets[i] || "";
      csv += '"' + formatTicket(i) + '","' + owner.replace(/"/g, '""') + '","' + (owner ? "Asignado" : "Disponible") + '"\n';
    }
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "rifa_navidena.csv";
    link.click();
  });

  document.getElementById("btnBackupJSON").addEventListener("click", function () {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "respaldo_rifa.json";
    link.click();
  });

  document.getElementById("inputRestoreJSON").addEventListener("change", function (e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (ev) {
      try {
        const imported = JSON.parse(ev.target.result);
        if (imported && imported.tickets) {
          state = imported;
          saveData();
          render();
          alert("Respaldo restaurado.");
          document.getElementById("modalConfig").classList.remove("open");
        }
      } catch (err) {
        alert("Archivo inválido.");
      }
    };
    reader.readAsText(file);
  });

  document.getElementById("btnOpenDraw").addEventListener("click", function () {
    document.getElementById("drawNumber").textContent = "---";
    document.getElementById("drawPerson").textContent = "Listo para sortear";
    document.getElementById("modalDraw").classList.add("open");
  });

  document.getElementById("btnCloseDraw").addEventListener("click", function () {
    document.getElementById("modalDraw").classList.remove("open");
  });

  document.getElementById("btnRunDraw").addEventListener("click", function () {
    const soldNumbers = Object.keys(state.tickets).filter(function (k) {
      const n = Number(k);
      return n >= state.min && n <= state.max && state.tickets[k];
    });
    if (soldNumbers.length === 0) {
      alert("Aún no hay boletos asignados.");
      return;
    }
    const btn = document.getElementById("btnRunDraw");
    btn.disabled = true;
    let ticks = 0;
    const timer = setInterval(function () {
      const randKey = soldNumbers[Math.floor(Math.random() * soldNumbers.length)];
      document.getElementById("drawNumber").textContent = formatTicket(randKey);
      document.getElementById("drawPerson").textContent = state.tickets[randKey];
      ticks++;
      if (ticks > 20) {
        clearInterval(timer);
        btn.disabled = false;
      }
    }, 70);
  });

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
    document.getElementById("btnInstall").style.display = "inline-flex";
  });

  document.getElementById("btnInstall").addEventListener("click", async function () {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    document.getElementById("btnInstall").style.display = "none";
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js").catch(function () {});
    });
  }

  loadData();
  render();
})();
