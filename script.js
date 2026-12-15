const STORAGE_KEY = "demo_incidentes_comunitarios_v1";

const sampleIncidents = [
  { id: 1, code: "INC-001", category: "Robo", sector: "Barrio Central", date: "2026-12-10", priority: "Alta", description: "Se reportó el robo de pertenencias en las inmediaciones del parque.", reporter: "María López", evidence: "" },
  { id: 2, code: "INC-002", category: "Vandalismo", sector: "Sector Norte", date: "2026-12-09", priority: "Media", description: "Se observaron daños en el mobiliario de un espacio comunitario.", reporter: "Carlos Pérez", evidence: "evidencia.jpg" },
  { id: 3, code: "INC-003", category: "Actividad sospechosa", sector: "Barrio Los Jardines", date: "2026-12-08", priority: "Baja", description: "Un residente reportó una situación inusual en su sector.", reporter: "Ana Torres", evidence: "" }
];

let incidents = loadIncidents();

const tableBody = document.getElementById("incident-table");
const searchInput = document.getElementById("search-input");
const priorityFilter = document.getElementById("priority-filter");
const categoryFilter = document.getElementById("category-filter");
const incidentDialog = document.getElementById("incident-dialog");
const detailDialog = document.getElementById("detail-dialog");
const incidentForm = document.getElementById("incident-form");

function loadIncidents() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [...sampleIncidents];
  } catch {
    return [...sampleIncidents];
  }
}

function saveIncidents() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(incidents));
  } catch {
    showToast("No se pudo guardar en el almacenamiento local.");
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function formatDate(dateString) {
  if (!dateString) return "—";
  const [year, month, day] = dateString.split("-");
  return `${day}/${month}/${year}`;
}

function renderIncidents() {
  const term = searchInput.value.trim().toLowerCase();
  const priority = priorityFilter.value;
  const category = categoryFilter.value;

  const filtered = incidents.filter(item => {
    const searchable = `${item.code} ${item.category} ${item.sector} ${item.description}`.toLowerCase();
    return searchable.includes(term)
      && (!priority || item.priority === priority)
      && (!category || item.category === category);
  });

  if (!filtered.length) {
    tableBody.innerHTML = '<tr><td colspan="6" class="empty">No se encontraron incidentes con esos filtros.</td></tr>';
    updateStats();
    return;
  }

  tableBody.innerHTML = filtered.map(item => `
    <tr>
      <td>${escapeHTML(item.code)}</td>
      <td>${escapeHTML(item.category)}</td>
      <td>${escapeHTML(item.sector)}</td>
      <td>${formatDate(item.date)}</td>
      <td><span class="priority ${item.priority.toLowerCase()}">${escapeHTML(item.priority)}</span></td>
      <td><button class="view-button" data-view="${item.id}">Ver detalle</button></td>
    </tr>
  `).join("");

  updateStats();
}

function updateStats() {
  const today = new Date();
  const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  document.getElementById("total-count").textContent = incidents.length;
  document.getElementById("high-count").textContent = incidents.filter(item => item.priority === "Alta").length;
  document.getElementById("today-count").textContent = incidents.filter(item => item.date === todayString).length;
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2800);
}

function openDetails(id) {
  const item = incidents.find(incident => incident.id === Number(id));
  if (!item) return;
  document.getElementById("detail-title").textContent = item.code;
  document.getElementById("detail-content").innerHTML = `
    <div class="detail-row"><strong>Categoría</strong>${escapeHTML(item.category)}</div>
    <div class="detail-row"><strong>Fecha del incidente</strong>${formatDate(item.date)}</div>
    <div class="detail-row"><strong>Ubicación</strong>${escapeHTML(item.sector)}</div>
    <div class="detail-row"><strong>Prioridad</strong>${escapeHTML(item.priority)}</div>
    <div class="detail-row"><strong>Descripción</strong>${escapeHTML(item.description)}</div>
    <div class="detail-row"><strong>Reportante</strong>${escapeHTML(item.reporter)}</div>
    <div class="detail-row"><strong>Evidencia</strong>${escapeHTML(item.evidence || "No adjuntada")}</div>
  `;
  detailDialog.showModal();
}

document.getElementById("open-form-button").addEventListener("click", () => {
  document.getElementById("incident-date").value = new Date().toISOString().slice(0, 10);
  incidentDialog.showModal();
});
document.getElementById("close-dialog").addEventListener("click", () => incidentDialog.close());
document.getElementById("cancel-dialog").addEventListener("click", () => incidentDialog.close());
document.getElementById("close-detail").addEventListener("click", () => detailDialog.close());

incidentForm.addEventListener("submit", event => {
  event.preventDefault();
  if (!incidentForm.reportValidity()) return;

  const file = document.getElementById("incident-evidence").files[0];
  if (file && !["image/jpeg", "image/png", "application/pdf"].includes(file.type)) {
    showToast("Selecciona una imagen JPG/PNG o un documento PDF.");
    return;
  }
  if (file && file.size > 5 * 1024 * 1024) {
    showToast("La evidencia no debe superar los 5 MB.");
    return;
  }

  const nextId = incidents.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
  const newIncident = {
    id: nextId,
    code: `INC-${String(nextId).padStart(3, "0")}`,
    date: document.getElementById("incident-date").value,
    category: document.getElementById("incident-category").value,
    priority: document.getElementById("incident-priority").value,
    sector: document.getElementById("incident-sector").value.trim(),
    description: document.getElementById("incident-description").value.trim(),
    reporter: document.getElementById("reporter-name").value.trim(),
    evidence: file ? file.name : ""
  };

  incidents.unshift(newIncident);
  saveIncidents();
  incidentForm.reset();
  incidentDialog.close();
  renderIncidents();
  showToast("Incidente registrado en esta demo.");
});

tableBody.addEventListener("click", event => {
  const button = event.target.closest("[data-view]");
  if (button) openDetails(button.dataset.view);
});

[searchInput, priorityFilter, categoryFilter].forEach(control => {
  control.addEventListener("input", renderIncidents);
  control.addEventListener("change", renderIncidents);
});

document.getElementById("clear-filters").addEventListener("click", () => {
  searchInput.value = "";
  priorityFilter.value = "";
  categoryFilter.value = "";
  renderIncidents();
});

renderIncidents();
