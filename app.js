const STORAGE_KEY = "notapintar_notes_v1";

const els = {
  noteList: document.getElementById("noteList"),
  searchInput: document.getElementById("searchInput"),
  tagFilter: document.getElementById("tagFilter"),
  titleInput: document.getElementById("titleInput"),
  tagInput: document.getElementById("tagInput"),
  bodyInput: document.getElementById("bodyInput"),
  newNoteBtn: document.getElementById("newNoteBtn"),
  pinBtn: document.getElementById("pinBtn"),
  deleteBtn: document.getElementById("deleteBtn"),
  exportBtn: document.getElementById("exportBtn"),
  importInput: document.getElementById("importInput"),
  saveStatus: document.getElementById("saveStatus"),
  countStatus: document.getElementById("countStatus"),
  netStatus: document.getElementById("netStatus"),
  installBtn: document.getElementById("installBtn")
};

let notes = loadNotes();
let activeId = notes[0]?.id ?? null;
let deferredPrompt = null;

function loadNotes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveNotes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  els.saveStatus.textContent = `Disimpan • ${new Date().toLocaleTimeString("ms-MY", { hour: "2-digit", minute: "2-digit" })}`;
}

function createNote() {
  const now = Date.now();
  const note = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(now),
    title: "",
    body: "",
    tag: "Peribadi",
    pinned: false,
    updatedAt: now
  };
  notes.unshift(note);
  activeId = note.id;
  saveNotes();
  renderAll();
  els.titleInput.focus();
}

function getActiveNote() {
  return notes.find((n) => n.id === activeId) || null;
}

function updateActiveNote() {
  const note = getActiveNote();
  if (!note) return;
  note.title = els.titleInput.value;
  note.tag = els.tagInput.value;
  note.body = els.bodyInput.value;
  note.updatedAt = Date.now();
  saveNotes();
  renderList();
  updateWordCount();
}

function deleteActiveNote() {
  if (!activeId) return;
  notes = notes.filter((n) => n.id !== activeId);
  activeId = notes[0]?.id ?? null;
  saveNotes();
  renderAll();
}

function togglePin() {
  const note = getActiveNote();
  if (!note) return;
  note.pinned = !note.pinned;
  note.updatedAt = Date.now();
  saveNotes();
  renderAll();
}

function updateWordCount() {
  const text = els.bodyInput.value.trim();
  const words = text ? text.split(/\s+/).length : 0;
  els.countStatus.textContent = `${words} patah perkataan`;
}

function renderList() {
  const q = els.searchInput.value.trim().toLowerCase();
  const tag = els.tagFilter.value;

  const filtered = notes
    .filter((n) => {
      const matchTag = !tag || n.tag === tag;
      const matchText =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.body.toLowerCase().includes(q) ||
        n.tag.toLowerCase().includes(q);
      return matchTag && matchText;
    })
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);

  els.noteList.innerHTML = "";

  if (!filtered.length) {
    els.noteList.innerHTML = `<div style="color:#94a3b8;font-size:0.85rem;">Tiada nota ditemui.</div>`;
    return;
  }

  for (const n of filtered) {
    const card = document.createElement("div");
    card.className = `note-card ${n.id === activeId ? "active" : ""}`;
    card.innerHTML = `
      <div class="note-card-top">
        <span>${escapeHtml(n.title || "Tanpa Tajuk")}</span>
        <span>${n.pinned ? "📌" : ""}</span>
      </div>
      <div class="note-preview">${escapeHtml(n.body || "Tiada kandungan")}</div>
      <div class="note-meta">
        <span>${escapeHtml(n.tag)}</span>
        <span>${new Date(n.updatedAt).toLocaleDateString("ms-MY")}</span>
      </div>
    `;
    card.addEventListener("click", () => {
      activeId = n.id;
      renderAll();
    });
    els.noteList.appendChild(card);
  }
}

function renderEditor() {
  const note = getActiveNote();
  const disabled = !note;
  els.titleInput.disabled = disabled;
  els.tagInput.disabled = disabled;
  els.bodyInput.disabled = disabled;
  els.pinBtn.disabled = disabled;
  els.deleteBtn.disabled = disabled;

  if (!note) {
    els.titleInput.value = "";
    els.bodyInput.value = "";
    els.pinBtn.textContent = "Pin";
    updateWordCount();
    return;
  }

  els.titleInput.value = note.title;
  els.tagInput.value = note.tag;
  els.bodyInput.value = note.body;
  els.pinBtn.textContent = note.pinned ? "Nyahpin" : "Pin";
  updateWordCount();
}

function renderAll() {
  renderList();
  renderEditor();
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// Eksport & Import sandaran
els.exportBtn.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(notes, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `notapintar-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

els.importInput.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data)) throw new Error("Format tidak sah");
    const map = new Map(notes.map((n) => [n.id, n]));
    for (const item of data) {
      if (item && item.id) map.set(item.id, item);
    }
    notes = Array.from(map.values());
    activeId = notes[0]?.id ?? null;
    saveNotes();
    renderAll();
  } catch {
    alert("Fail JSON tidak sah untuk diimport.");
  }
  e.target.value = "";
});

// Event listener
els.newNoteBtn.addEventListener("click", createNote);
els.deleteBtn.addEventListener("click", deleteActiveNote);
els.pinBtn.addEventListener("click", togglePin);
els.titleInput.addEventListener("input", updateActiveNote);
els.tagInput.addEventListener("change", updateActiveNote);
els.bodyInput.addEventListener("input", updateActiveNote);
els.searchInput.addEventListener("input", renderList);
els.tagFilter.addEventListener("change", renderList);

// Status talian
function syncNetworkStatus() {
  const online = navigator.onLine;
  els.netStatus.textContent = online ? "• Dalam talian" : "• Luar talian";
  els.netStatus.style.color = online ? "#4ade80" : "#fbbf24";
}
window.addEventListener("online", syncNetworkStatus);
window.addEventListener("offline", syncNetworkStatus);
syncNetworkStatus();

// Install prompt PWA
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  els.installBtn.hidden = false;
});

els.installBtn.addEventListener("click", async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  els.installBtn.hidden = true;
});

// Daftar Service Worker
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(console.error);
  });
}

if (!notes.length) {
  createNote();
} else {
  renderAll();
}