
// Basic state
let state = {
  stage: "",
  type: "",
  maturity: "",
  relevance: "",
  search: "",
  sortKey: "",
  sortDir: "asc"
};

const tableBody = document.querySelector("#implTable tbody");
const stageSel = document.getElementById("stageFilter");
const typeSel = document.getElementById("typeFilter");
const maturitySel = document.getElementById("maturityFilter");
const relevanceSel = document.getElementById("relevanceFilter");
const searchInput = document.getElementById("searchInput");
const resetBtn = document.getElementById("resetBtn");
const exportBtn = document.getElementById("exportBtn");
const printBtn = document.getElementById("printBtn");

function uniqueSorted(arr) {
  return [...new Set(arr)].filter(Boolean).sort((a,b)=>a.localeCompare(b));
}

function populateFilters() {
  const stages = uniqueSorted(DATA.map(d=>d["Stage"]));
  const types = uniqueSorted(DATA.map(d=>d["AI Type"]));
  const maturities = uniqueSorted(DATA.map(d=>d["Maturity"]));
  const relevances = uniqueSorted(DATA.map(d=>d["Electrical Relevance"]));

  for (const v of stages) stageSel.insertAdjacentHTML("beforeend", `<option>${v}</option>`);
  for (const v of types) typeSel.insertAdjacentHTML("beforeend", `<option>${v}</option>`);
  for (const v of maturities) maturitySel.insertAdjacentHTML("beforeend", `<option>${v}</option>`);
  for (const v of relevances) relevanceSel.insertAdjacentHTML("beforeend", `<option>${v}</option>`);
}

function filterData() {
  const q = state.search.trim().toLowerCase();
  return DATA.filter(d => {
    const matchesStage = !state.stage || d["Stage"] === state.stage;
    const matchesType = !state.type || d["AI Type"] === state.type;
    const matchesMat = !state.maturity || d["Maturity"] === state.maturity;
    const matchesRel = !state.relevance || d["Electrical Relevance"] === state.relevance;
    const hay = [d["Task"], d["Product"], d["Company"], d["What it does"], d["Notes"], d["Stage"], d["AI Type"], d["Maturity"]].join(" ").toLowerCase();
    const matchesQ = !q || hay.includes(q);
    return matchesStage && matchesType && matchesMat && matchesRel && matchesQ;
  });
}

function sortData(rows) {
  const { sortKey, sortDir } = state;
  if (!sortKey) return rows;
  const mult = sortDir === "asc" ? 1 : -1;
  return [...rows].sort((a,b)=> (a[sortKey]||"").localeCompare(b[sortKey]||"") * mult);
}

function renderTable() {
  const filtered = sortData(filterData());
  tableBody.innerHTML = "";
  for (const d of filtered) {
    const a = document.createElement("a");
    a.href = d["Evidence"];
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = "Link";

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${d["Stage"]}</td>
      <td>${d["Task"]}</td>
      <td>${d["Product"]}</td>
      <td>${d["Company"]}</td>
      <td>${d["AI Type"]}</td>
      <td>${d["What it does"]}</td>
      <td><a href="${d["Evidence"]}" target="_blank" rel="noopener">Evidence</a></td>
      <td>${d["Maturity"]}</td>
      <td>${d["Electrical Relevance"]}</td>
      <td>${d["Notes"]}</td>
    `;
    tableBody.appendChild(tr);
  }
  updateCharts(filtered);
}

let stageChart, typeChart;
function destroyCharts() {
  if (stageChart) { stageChart.destroy(); stageChart = null; }
  if (typeChart) { typeChart.destroy(); typeChart = null; }
}

function countBy(rows, key) {
  const m = new Map();
  for (const r of rows) m.set(r[key], (m.get(r[key])||0) + 1);
  return Array.from(m.entries()).sort((a,b)=> b[1]-a[1]);
}

function updateCharts(filtered) {
  destroyCharts();
  const byStage = countBy(filtered, "Stage");
  const byType = countBy(filtered, "AI Type");

  const ctxStage = document.getElementById("stageChart");
  const ctxType  = document.getElementById("typeChart");

  stageChart = new Chart(ctxStage, {
    type: "bar",
    data: {
      labels: byStage.map(x=>x[0]),
      datasets: [{ label: "Count", data: byStage.map(x=>x[1]) }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: { x: { ticks: { maxRotation: 60, minRotation: 0 } }, y: { beginAtZero: true, precision: 0 } }
    }
  });

  typeChart = new Chart(ctxType, {
    type: "bar",
    data: {
      labels: byType.map(x=>x[0]),
      datasets: [{ label: "Count", data: byType.map(x=>x[1]) }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: { x: { ticks: { maxRotation: 45, minRotation: 0 } }, y: { beginAtZero: true, precision: 0 } }
    }
  });
}

function exportCSV() {
  const rows = sortData(filterData());
  const headers = ["Stage","Task","Product","Company","AI Type","What it does","Evidence","Maturity","Electrical Relevance","Notes"];
  const csv = [headers.join(",")]
    .concat(rows.map(r => headers.map(h => `"${String(r[h]||"").replace(/"/g,'""')}"`).join(",")))
    .join("\n");
  const blob = new Blob([csv], {type: "text/csv;charset=utf-8;"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "ai_in_construction_filtered.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function attachEvents() {
  stageSel.addEventListener("change", e=>{ state.stage = e.target.value; renderTable(); });
  typeSel.addEventListener("change", e=>{ state.type = e.target.value; renderTable(); });
  maturitySel.addEventListener("change", e=>{ state.maturity = e.target.value; renderTable(); });
  relevanceSel.addEventListener("change", e=>{ state.relevance = e.target.value; renderTable(); });
  searchInput.addEventListener("input", e=>{ state.search = e.target.value; renderTable(); });
  resetBtn.addEventListener("click", ()=>{
    state = { stage:"", type:"", maturity:"", relevance:"", search:"", sortKey:"", sortDir:"asc" };
    stageSel.value = typeSel.value = maturitySel.value = relevanceSel.value = "";
    searchInput.value = "";
    renderTable();
  });
  exportBtn.addEventListener("click", exportCSV);
  printBtn.addEventListener("click", ()=>window.print());

  // Sorting
  document.querySelectorAll("#implTable thead th").forEach(th=>{
    th.addEventListener("click", ()=>{
      const key = th.getAttribute("data-key");
      if (state.sortKey === key) {
        state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
      } else {
        state.sortKey = key;
        state.sortDir = "asc";
      }
      renderTable();
      document.querySelectorAll("#implTable thead th").forEach(x=>x.classList.remove("sorted-asc","sorted-desc"));
      th.classList.add(state.sortDir === "asc" ? "sorted-asc" : "sorted-desc");
    });
  });
}

function init() {
  populateFilters();
  attachEvents();
  renderTable();
}
document.addEventListener("DOMContentLoaded", init);
