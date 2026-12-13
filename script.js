"use strict";

const STORAGE_KEYS = {
  tasks: "essentiel-tasks-v1",
  categories: "essentiel-categories-v1",
  theme: "essentiel-theme-v1",
};

/**
 * Anciennes catégories par défaut qui ont été supprimées.
 * Toute tâche stockée avec l'une de ces catégories est migrée vers "Autre".
 */
const OLD_DEFAULT_CATEGORIES = ["Personnel", "Travail", "Études", "Bien-être"];

/**
 * Catégorie de remplacement pour les tâches dont la catégorie d'origine n'existe plus.
 */
const FALLBACK_CATEGORY = "Autre";

const DEFAULT_CATEGORIES = [
  // Web
  { name: "JavaScript", groupe: "Web", color: "#e7b91a", icone: "JS" },
  { name: "TypeScript", groupe: "Web", color: "#3178c6", icone: "TS" },
  { name: "HTML", groupe: "Web", color: "#e34c26", icone: "HT" },
  { name: "CSS", groupe: "Web", color: "#087ea4", icone: "CS" },
  { name: "PHP", groupe: "Web", color: "#777bb4", icone: "PH" },

  // Généralistes
  { name: "Python", groupe: "Généralistes", color: "#3776ab", icone: "PY" },
  { name: "Java", groupe: "Généralistes", color: "#e76f00", icone: "JV" },
  { name: "C", groupe: "Généralistes", color: "#6a86a9", icone: "C" },
  { name: "C++", groupe: "Généralistes", color: "#3d7bb4", icone: "C++" },
  { name: "C#", groupe: "Généralistes", color: "#68217a", icone: "C#" },
  { name: "Go", groupe: "Généralistes", color: "#00add8", icone: "GO" },
  { name: "Rust", groupe: "Généralistes", color: "#dea584", icone: "RS" },
  { name: "Kotlin", groupe: "Généralistes", color: "#7f52ff", icone: "KT" },
  { name: "Swift", groupe: "Généralistes", color: "#f54c2a", icone: "SW" },
  { name: "Dart", groupe: "Généralistes", color: "#0175c2", icone: "DA" },
  { name: "Ruby", groupe: "Généralistes", color: "#cc342d", icone: "RB" },

  // Données et scripts
  { name: "SQL", groupe: "Données et scripts", color: "#4a77a8", icone: "SQL" },
  { name: "R", groupe: "Données et scripts", color: "#216c8e", icone: "R" },
  { name: "MATLAB", groupe: "Données et scripts", color: "#f0e04a", icone: "MA" },
  { name: "Bash / Shell", groupe: "Données et scripts", color: "#4eaa25", icone: "SH" },
  { name: "PowerShell", groupe: "Données et scripts", color: "#012456", icone: "PS" },
  { name: "Lua", groupe: "Données et scripts", color: "#000080", icone: "LU" },
  { name: "Perl", groupe: "Données et scripts", color: "#0000a0", icone: "PE" },

  // Autres
  { name: "Scala", groupe: "Autres", color: "#dc322f", icone: "SC" },
  { name: "Haskell", groupe: "Autres", color: "#5e5086", icone: "HS" },
  { name: "Elixir", groupe: "Autres", color: "#4b2759", icone: "EL" },
  { name: "Julia", groupe: "Autres", color: "#a270ba", icone: "JU" },
  { name: "Assembly", groupe: "Autres", color: "#8e43ad", icone: "AS" },
  { name: "Objective-C", groupe: "Autres", color: "#0e78c3", icone: "OC" },
  { name: "Solidity", groupe: "Autres", color: "#404040", icone: "SO" },

  // Catégorie fourre-tout (toujours en fin de liste)
  { name: "Autre", groupe: "Autre", color: "#697386", icone: "…" },
];

const PRIORITY_ORDER = { haute: 0, moyenne: 1, basse: 2 };
const PRIORITY_LABELS = { haute: "Haute", moyenne: "Moyenne", basse: "Basse" };
const PRIORITY_COLORS = { haute: "#b55f58", moyenne: "#a97835", basse: "#587d68" };

let appStartedAt = Date.now();
let tasks = loadTasks();
let categories = loadCategories();
let activeFilter = "toutes";
let installPrompt = null;
let undoState = null;
let toastTimer = 0;
let dragState = null;

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

document.addEventListener("DOMContentLoaded", startApplication);

/**
 * Initialise l'interface, les préférences et les interactions.
 */
function startApplication() {
  const savedTheme = readStorage(STORAGE_KEYS.theme);
  const initialTheme =
    savedTheme === "light" || savedTheme === "dark"
      ? savedTheme
      : window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
  applyTheme(initialTheme, savedTheme === "light" || savedTheme === "dark");
  appStartedAt = Date.now();
  if (window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true) {
    $("#install-button").hidden = true;
  }
  updateNotificationButton();
  renderDateHeading();
  renderCategoryOptions();
  renderApplication();
  bindEvents();
  registerServiceWorker();
  window.setInterval(checkDueReminders, 15000);
}

/**
 * Charge les tâches locales en rejetant les entrées mal formées.
 */
function loadTasks() {
  const raw = readStorage(STORAGE_KEYS.tasks);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new TypeError("La liste sauvegardée n'est pas un tableau.");

    const migratedTasks = parsed.map((task) => {
      if (OLD_DEFAULT_CATEGORIES.includes(task.category)) {
        return { ...task, category: FALLBACK_CATEGORY };
      }
      return task;
    });

    const validTasks = migratedTasks.filter(isValidTask);
    if (validTasks.length !== parsed.length) {
      queueMicrotask(() =>
        showToast("Certaines tâches sauvegardées étaient invalides et ont été ignorées."),
      );
    }
    return validTasks;
  } catch (error) {
    console.warn("Impossible de charger les tâches sauvegardées.", error);
    queueMicrotask(() =>
      showToast("La sauvegarde des tâches est illisible. Une nouvelle liste a été créée."),
    );
    return [];
  }
}

/**
 * Charge les catégories personnalisées sans remplacer les catégories de base.
 */
function loadCategories() {
  const raw = readStorage(STORAGE_KEYS.categories);
  if (!raw) return [...DEFAULT_CATEGORIES];

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new TypeError("La liste de catégories n'est pas un tableau.");
    const custom = parsed.filter(isValidCategory);
    const names = new Set(
      DEFAULT_CATEGORIES.map((category) => category.name.toLocaleLowerCase("fr")),
    );
    return [
      ...DEFAULT_CATEGORIES,
      ...custom.filter((category) => {
        const key = category.name.toLocaleLowerCase("fr");
        if (names.has(key)) return false;
        names.add(key);
        return true;
      }),
    ];
  } catch (error) {
    console.warn("Impossible de charger les catégories personnalisées.", error);
    queueMicrotask(() => showToast("Les catégories personnalisées n’ont pas pu être lues."));
    return [...DEFAULT_CATEGORIES];
  }
}

/**
 * Lit le stockage local avec un message explicite en cas de refus du navigateur.
 */
function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.warn(`Lecture impossible dans le stockage local (${key}).`, error);
    queueMicrotask(() => showToast("Le navigateur ne permet pas de lire les données locales."));
    return null;
  }
}

/**
 * Vérifie les champs attendus pour une tâche importée ou sauvegardée.
 */
function isValidTask(task) {
  return Boolean(
    task &&
    typeof task === "object" &&
    typeof task.id === "string" &&
    task.id.length > 0 &&
    typeof task.title === "string" &&
    task.title.trim().length > 0 &&
    task.title.length <= 120 &&
    typeof task.description === "string" &&
    task.description.length <= 500 &&
    typeof task.category === "string" &&
    ["haute", "moyenne", "basse"].includes(task.priority) &&
    typeof task.completed === "boolean" &&
    (task.dueDate === "" || isValidDate(task.dueDate)) &&
    (task.reminderAt === undefined ||
      task.reminderAt === "" ||
      isValidLocalDateTime(task.reminderAt)) &&
    (task.remindedAt === undefined || typeof task.remindedAt === "string"),
  );
}

/**
 * Vérifie une catégorie personnalisée et sa couleur hexadécimale.
 */
function isValidCategory(category) {
  return Boolean(
    category &&
    typeof category === "object" &&
    typeof category.name === "string" &&
    category.name.trim().length > 0 &&
    category.name.length <= 32 &&
    typeof category.groupe === "string" &&
    category.groupe.trim().length > 0 &&
    typeof category.color === "string" &&
    /^#[\da-f]{6}$/i.test(category.color),
  );
}

/**
 * Vérifie une date réelle au format ISO attendu par les champs date.
 */
function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00`);
  const [year, month, day] = value.split("-").map(Number);
  return (
    !Number.isNaN(date.getTime()) &&
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

/**
 * Vérifie une date et heure locale au format d'un champ datetime-local.
 */
function isValidLocalDateTime(value) {
  if (typeof value !== "string") return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day, hour, minute);
  return (
    !Number.isNaN(date.getTime()) &&
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    date.getHours() === hour &&
    date.getMinutes() === minute
  );
}

/**
 * Enregistre l'état courant sans interrompre l'utilisation si le stockage est plein.
 */
function persistTasks() {
  return writeStorage(
    STORAGE_KEYS.tasks,
    JSON.stringify(tasks),
    "Les tâches n’ont pas pu être sauvegardées.",
  );
}

/**
 * Enregistre une valeur locale et signale les erreurs de stockage.
 */
function writeStorage(
  key,
  value,
  errorMessage = "Le navigateur n’a pas pu enregistrer cette modification.",
) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (error) {
    console.warn(`Écriture impossible dans le stockage local (${key}).`, error);
    showToast(errorMessage);
    return false;
  }
}

/**
 * Applique et mémorise le thème actif.
 */
function applyTheme(theme, persist = true) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  const button = $("#theme-button");
  button.setAttribute("aria-pressed", String(isDark));
  button.setAttribute("aria-label", isDark ? "Activer le thème clair" : "Activer le thème sombre");
  $("meta[name='theme-color']").content = isDark ? "#1d211e" : "#f7f7f4";
  if (persist) writeStorage(STORAGE_KEYS.theme, theme);
}

/**
 * Affiche la date du jour dans l'en-tête d'accueil.
 */
function renderDateHeading() {
  const today = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  $("#today-label").textContent = today.toLocaleUpperCase("fr-FR");
}

/**
 * Relie les formulaires, filtres, actions de liste et commandes PWA.
 */
function bindEvents() {
  $("#task-form").addEventListener("submit", handleAddTask);
  $("#task-list").addEventListener("change", handleTaskChange);
  $("#task-list").addEventListener("click", handleTaskAction);
  $("#task-list").addEventListener("pointerdown", handleDragStart);
  $("#task-list").addEventListener("pointermove", handleDragMove);
  $("#task-list").addEventListener("pointerup", handleDragEnd);
  $("#task-list").addEventListener("pointercancel", clearDragState);
  $("#filter-nav").addEventListener("click", handleFilterClick);
  $("#category-filter").addEventListener("change", renderApplication);
  $("#task-search").addEventListener("input", renderApplication);
  $("#sort-select").addEventListener("change", renderApplication);
  $("#theme-button").addEventListener("click", () => {
    applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  });
  $("#notification-button").addEventListener("click", handleNotificationPermission);
  $("#new-category-button").addEventListener("click", openCategoryDialog);
  $("#category-form").addEventListener("submit", handleAddCategory);
  $("#close-category-dialog").addEventListener("click", () => $("#category-dialog").close());
  $("#cancel-category").addEventListener("click", () => $("#category-dialog").close());
  $("#edit-form").addEventListener("submit", handleEditTask);
  $("#close-edit-dialog").addEventListener("click", () => $("#edit-dialog").close());
  $("#cancel-edit").addEventListener("click", () => $("#edit-dialog").close());
  $("#export-button").addEventListener("click", exportTasks);
  $("#export-secondary-button").addEventListener("click", exportTasks);
  $("#import-input").addEventListener("change", importTasks);
  $("#undo-button").addEventListener("click", undoDelete);
  $("#close-toast-button").addEventListener("click", hideToast);
  $("#empty-add-button").addEventListener("click", () => $("#task-title").focus());
  $("#install-button").addEventListener("click", installApplication);

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
    $("#install-button").hidden = false;
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    $("#install-button").hidden = true;
    showToast("Essentiel est installée sur ton appareil.");
  });
}

/**
 * Crée une tâche à partir du formulaire rapide.
 */
function handleAddTask(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const data = new FormData(form);
  const title = String(data.get("title") || "").trim();
  const category = String(data.get("category") || "");
  const reminderAt = String(data.get("reminderAt") || "");
  const message = $("#task-message");

  if (!title) {
    setFormMessage(message, "Ajoute un titre pour ta tâche.");
    $("#task-title").focus();
    return;
  }
  if (!categories.some((item) => item.name === category)) {
    setFormMessage(message, "Choisis une catégorie pour cette tâche.");
    $("#task-category").focus();
    return;
  }
  if (
    reminderAt &&
    (!isValidLocalDateTime(reminderAt) || new Date(reminderAt).getTime() <= Date.now())
  ) {
    setFormMessage(message, "Choisis une date et une heure futures pour le rappel.");
    $("#task-reminder-at").focus();
    return;
  }

  tasks.unshift({
    id: createId(),
    title,
    description: String(data.get("description") || "").trim(),
    category,
    priority: String(data.get("priority") || "moyenne"),
    dueDate: String(data.get("dueDate") || ""),
    reminderAt,
    remindedAt: "",
    completed: false,
    createdAt: new Date().toISOString(),
  });
  const saved = persistTasks();
  form.reset();
  renderCategoryOptions();
  renderApplication();
  setFormMessage(
    message,
    saved ? "C’est noté. Une chose à la fois." : "Tâche ajoutée, mais la sauvegarde a échoué.",
    saved ? "success" : "error",
  );
  $("#task-title").focus();
}

/**
 * Crée un identifiant local unique, même sans crypto.randomUUID.
 */
function createId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * Réagit au cochage ou au décochage d'une tâche.
 */
function handleTaskChange(event) {
  const checkbox = event.target.closest("[data-action='toggle']");
  if (!checkbox) return;
  const task = tasks.find((item) => item.id === checkbox.dataset.id);
  if (!task) return;
  task.completed = checkbox.checked;
  task.updatedAt = new Date().toISOString();
  persistTasks();
  renderApplication();
}

/**
 * Exécute une action de tâche, dont la suppression annulable.
 */
function handleTaskAction(event) {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const { action, id } = button.dataset;

  if (action === "edit") openEditDialog(id);
  if (action === "delete") deleteTask(id);
  if (action === "move-up") moveTaskBy(id, -1);
  if (action === "move-down") moveTaskBy(id, 1);
}

/**
 * Supprime une tâche et conserve juste assez d'informations pour l'annuler.
 */
function deleteTask(taskId) {
  const index = tasks.findIndex((task) => task.id === taskId);
  if (index < 0) return;
  undoState = { task: tasks[index], index };
  tasks.splice(index, 1);
  const saved = persistTasks();
  renderApplication();
  showToast(saved ? "Tâche supprimée." : "Tâche supprimée, mais la sauvegarde a échoué.", true);
}

/**
 * Restaure la dernière tâche supprimée à sa position précédente.
 */
function undoDelete() {
  if (!undoState) return;
  const { task, index } = undoState;
  tasks.splice(Math.min(index, tasks.length), 0, task);
  undoState = null;
  const saved = persistTasks();
  renderApplication();
  if (saved) showToast("Tâche restaurée.");
}

/**
 * Ouvre la fenêtre d'édition avec les données de la tâche sélectionnée.
 */
function openEditDialog(taskId) {
  const task = tasks.find((item) => item.id === taskId);
  if (!task) return;
  $("#edit-id").value = task.id;
  $("#edit-title").value = task.title;
  $("#edit-description").value = task.description;
  $("#edit-category").value = task.category;
  $("#edit-priority").value = task.priority;
  $("#edit-due-date").value = task.dueDate;
  $("#edit-reminder-at").value = task.reminderAt || "";
  setFormMessage($("#edit-message"), "");
  $("#edit-dialog").showModal();
  $("#edit-title").focus();
}

/**
 * Valide puis enregistre les changements d'une tâche existante.
 */
function handleEditTask(event) {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const task = tasks.find((item) => item.id === String(data.get("id") || ""));
  const title = String(data.get("title") || "").trim();
  const category = String(data.get("category") || "");
  const reminderAt = String(data.get("reminderAt") || "");
  if (!task) {
    setFormMessage($("#edit-message"), "Cette tâche n’existe plus.");
    return;
  }
  if (!title || !categories.some((item) => item.name === category)) {
    setFormMessage($("#edit-message"), "Vérifie le titre et la catégorie.");
    return;
  }
  const reminderChanged = reminderAt !== (task.reminderAt || "");
  if (
    reminderAt &&
    (!isValidLocalDateTime(reminderAt) ||
      (reminderChanged && new Date(reminderAt).getTime() <= Date.now()))
  ) {
    setFormMessage($("#edit-message"), "Choisis une date future ou efface ce rappel.");
    $("#edit-reminder-at").focus();
    return;
  }

  Object.assign(task, {
    title,
    description: String(data.get("description") || "").trim(),
    category,
    priority: String(data.get("priority") || "moyenne"),
    dueDate: String(data.get("dueDate") || ""),
    reminderAt,
    remindedAt: reminderChanged ? "" : task.remindedAt || "",
    updatedAt: new Date().toISOString(),
  });
  persistTasks();
  $("#edit-dialog").close();
  renderApplication();
  showToast("Modifications enregistrées.");
}

/**
 * Affiche la fenêtre d'ajout de catégorie et réinitialise son message.
 */
function openCategoryDialog() {
  $("#category-form").reset();
  setFormMessage($("#category-message"), "");

  const groupeSelect = $("#category-groupe");
  groupeSelect.replaceChildren();
  const groupes = new Set(categories.map((c) => c.groupe));
  for (const g of groupes) {
    const option = document.createElement("option");
    option.value = g;
    option.textContent = g;
    groupeSelect.append(option);
  }

  $("#category-dialog").showModal();
  $("#category-name").focus();
}

/**
 * Ajoute une catégorie personnalisée avec son propre code couleur.
 */
function handleAddCategory(event) {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const name = String(data.get("name") || "").trim();
  const groupe = String(data.get("groupe") || "Autre").trim();
  const color = String(data.get("color") || "");
  const message = $("#category-message");

  if (!name || !groupe || !/^#[\da-f]{6}$/i.test(color)) {
    setFormMessage(message, "Indique un nom et une couleur valides.");
    return;
  }
  if (
    categories.some((item) => item.name.toLocaleLowerCase("fr") === name.toLocaleLowerCase("fr"))
  ) {
    setFormMessage(message, "Une catégorie porte déjà ce nom.");
    $("#category-name").focus();
    return;
  }

  const category = { name, groupe, color };
  categories.push(category);
  if (
    !writeStorage(
      STORAGE_KEYS.categories,
      JSON.stringify(categories.slice(DEFAULT_CATEGORIES.length)),
    )
  ) {
    categories.pop();
    return;
  }
  renderCategoryOptions();
  $("#task-category").value = name;
  $("#category-dialog").close();
  renderApplication();
  showToast(`Catégorie « ${name} » créée.`);
}

/**
 * Remplit les listes de catégories en conservant les choix en cours.
 */
function renderCategoryOptions() {
  const taskSelect = $("#task-category");
  const editSelect = $("#edit-category");
  const filterSelect = $("#category-filter");
  const previousTask = taskSelect.value;
  const previousEdit = editSelect.value;
  const previousFilter = filterSelect.value;

  taskSelect.replaceChildren();
  editSelect.replaceChildren();
  filterSelect.replaceChildren(makeOption("toutes", "Toutes les catégories"));
  taskSelect.append(makeOption("", "Choisir une catégorie"));

  // Regroupe par optgroup
  const groupes = new Map();
  for (const category of categories) {
    if (!groupes.has(category.groupe)) {
      groupes.set(category.groupe, []);
    }
    groupes.get(category.groupe).push(category);
  }

  const createOptgroup = (label, categories, targetSelect, showCount, tasks) => {
    const group = document.createElement("optgroup");
    group.label = label;
    for (const category of categories) {
      let labelText = `${category.icone || ""} ${category.name}`;
      if (showCount && tasks) {
        const count = tasks.filter((t) => t.category === category.name).length;
        labelText += ` (${count})`;
      }
      const option = document.createElement("option");
      option.value = category.name;
      option.textContent = labelText;
      group.append(option);
    }
    targetSelect.append(group);
  };

  // Pour le formulaire et l'édition (sans compteur)
  for (const [groupeName, cats] of groupes) {
    createOptgroup(groupeName, cats, taskSelect, false, null);
    createOptgroup(groupeName, cats, editSelect, false, null);
  }

  // Pour le filtre (avec compteur)
  for (const [groupeName, cats] of groupes) {
    createOptgroup(groupeName, cats, filterSelect, true, tasks);
  }

  taskSelect.value = categories.some((item) => item.name === previousTask) ? previousTask : "";
  editSelect.value = categories.some((item) => item.name === previousEdit)
    ? previousEdit
    : categories[0].name;
  filterSelect.value =
    previousFilter === "toutes" || categories.some((item) => item.name === previousFilter)
      ? previousFilter
      : "toutes";
}

/**
 * Crée une option avec du texte sûr (sans interpréter de HTML).
 */
function makeOption(value, label) {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = label;
  return option;
}

/**
 * Met à jour le filtre d'état choisi dans la navigation latérale.
 */
function handleFilterClick(event) {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  activeFilter = button.dataset.filter;
  $$(".filter-link", $("#filter-nav")).forEach((item) => {
    const selected = item === button;
    item.classList.toggle("is-active", selected);
    item.setAttribute("aria-pressed", String(selected));
  });
  renderApplication();
}

/**
 * Calcule les tâches affichées en combinant état, recherche et catégorie.
 */
function getVisibleTasks() {
  const query = $("#task-search").value.trim().toLocaleLowerCase("fr");
  const selectedCategory = $("#category-filter").value;
  const today = getTodayString();
  const visible = tasks.filter((task) => {
    const overdue = isOverdue(task);
    const matchesFilter =
      activeFilter === "toutes" ||
      (activeFilter === "a-faire" && !task.completed) ||
      (activeFilter === "terminees" && task.completed) ||
      (activeFilter === "en-retard" && overdue) ||
      (activeFilter === "aujourdhui" && !task.completed && task.dueDate === today);
    const matchesCategory = selectedCategory === "toutes" || task.category === selectedCategory;
    const haystack =
      `${task.title} ${task.description} ${task.category} ${PRIORITY_LABELS[task.priority]}`.toLocaleLowerCase(
        "fr",
      );
    return matchesFilter && matchesCategory && (!query || haystack.includes(query));
  });

  const sort = $("#sort-select").value;
  if (sort === "date") {
    visible.sort((a, b) => (a.dueDate || "9999-12-31").localeCompare(b.dueDate || "9999-12-31"));
  } else if (sort === "priorite") {
    visible.sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
  } else if (sort === "alphabetique") {
    visible.sort((a, b) => a.title.localeCompare(b.title, "fr", { sensitivity: "base" }));
  }
  return visible;
}

/**
 * Redessine les tâches, les compteurs, la progression et l'état vide.
 */
function renderApplication() {
  const visibleTasks = getVisibleTasks();
  const list = $("#task-list");
  list.replaceChildren(...visibleTasks.map(createTaskCard));
  updateDashboard();
  updateFilterCounts();
  $("#heading-count").textContent = String(tasks.length);
  $("#results-count").textContent =
    `${visibleTasks.length} tâche${visibleTasks.length === 1 ? "" : "s"} affichée${visibleTasks.length === 1 ? "" : "s"}`;

  const empty = visibleTasks.length === 0;
  $("#empty-state").hidden = !empty;
  if (empty && tasks.length === 0) {
    $("#empty-title").textContent = "Tout commence par un petit pas.";
    $("#empty-description").textContent =
      "Ajoute ta première tâche et crée une journée qui te ressemble.";
    $("#empty-add-button").hidden = false;
  } else if (empty) {
    $("#empty-title").textContent = "Rien à afficher pour le moment.";
    $("#empty-description").textContent = "Essaie un autre filtre ou une recherche différente.";
    $("#empty-add-button").hidden = true;
  }
}

/**
 * Met à jour les statistiques globales sans tenir compte des filtres.
 */
function updateDashboard() {
  const completed = tasks.filter((task) => task.completed).length;
  const overdue = tasks.filter(isOverdue).length;
  const percentage = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
  $("#total-count").textContent = String(tasks.length);
  $("#progress-value").textContent = `${percentage} %`;
  $("#progress-track").setAttribute("aria-valuenow", String(percentage));
  $("#progress-fill").style.width = `${percentage}%`;
  const overdueCount = $("#overdue-count");
  overdueCount.replaceChildren(document.createTextNode(`${overdue} `));
  const overdueLabel = document.createElement("span");
  overdueLabel.textContent = "en retard";
  overdueCount.append(overdueLabel);
}

/**
 * Actualise les chiffres affichés dans les filtres.
 */
function updateFilterCounts() {
  $("#all-filter-count").textContent = String(tasks.length);
  $("#todo-filter-count").textContent = String(tasks.filter((task) => !task.completed).length);
  $("#done-filter-count").textContent = String(tasks.filter((task) => task.completed).length);
  $("#late-filter-count").textContent = String(tasks.filter(isOverdue).length);
  $("#today-filter-count").textContent = String(
    tasks.filter((task) => !task.completed && task.dueDate === getTodayString()).length,
  );
}

/**
 * Construit une carte de tâche sans injecter de contenu HTML utilisateur.
 */
function createTaskCard(task, index, visibleTasks) {
  const item = document.createElement("li");
  item.className = "task-card";
  item.dataset.id = task.id;
  item.classList.toggle("is-completed", task.completed);
  item.classList.toggle("is-overdue", isOverdue(task));

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "task-checkbox";
  checkbox.checked = task.completed;
  checkbox.dataset.action = "toggle";
  checkbox.dataset.id = task.id;
  checkbox.setAttribute(
    "aria-label",
    `${task.completed ? "Marquer comme à faire" : "Marquer comme terminée"} : ${task.title}`,
  );

  const body = document.createElement("div");
  body.className = "task-card__body";
  const titleRow = document.createElement("div");
  titleRow.className = "task-card__title-row";
  const title = document.createElement("h3");
  title.className = "task-card__title";
  title.textContent = task.title;
  titleRow.append(title);
  body.append(titleRow);

  if (task.description) {
    const description = document.createElement("p");
    description.className = "task-card__description";
    description.textContent = task.description;
    body.append(description);
  }

  const meta = document.createElement("div");
  meta.className = "task-card__meta";
  const category = categories.find((item) => item.name === task.category);
  const categoryBadge = document.createElement("span");
  categoryBadge.className = "task-badge";
  categoryBadge.textContent = task.category;
  categoryBadge.style.setProperty("--badge-color", `${category?.color || "#85877f"}24`);
  categoryBadge.style.setProperty("--badge-accent", category?.color || "#85877f");
  meta.append(categoryBadge);

  const priority = document.createElement("span");
  priority.className = `priority-badge priority-badge--${task.priority}`;
  priority.textContent = `Priorité ${PRIORITY_LABELS[task.priority]}`;
  priority.setAttribute("aria-label", `Priorité ${PRIORITY_LABELS[task.priority]}`);
  priority.style.setProperty("--priority-color", PRIORITY_COLORS[task.priority]);
  meta.append(priority);

  if (task.dueDate) {
    const due = document.createElement("span");
    due.className = "due-badge";
    due.textContent = `Pour le ${formatDate(task.dueDate)}`;
    if (isOverdue(task)) {
      due.classList.add("is-overdue");
      due.textContent = `En retard · ${formatDate(task.dueDate)}`;
    } else if (task.dueDate === getTodayString()) {
      due.textContent = `Aujourd’hui · ${formatDate(task.dueDate)}`;
    }
    meta.append(due);
  }
  if (task.reminderAt) {
    const reminder = document.createElement("span");
    reminder.className = "reminder-badge";
    reminder.textContent = `Rappel · ${formatReminderDateTime(task.reminderAt)}`;
    meta.append(reminder);
  }
  body.append(meta);

  const actions = document.createElement("div");
  actions.className = "task-card__actions";
  const manualOrder = $("#sort-select").value === "manuel";
  actions.append(
    createActionButton(
      "move-up",
      task.id,
      "↑",
      "Déplacer vers le haut",
      !manualOrder || index === 0,
      "task-action--move",
    ),
    createActionButton(
      "move-down",
      task.id,
      "↓",
      "Déplacer vers le bas",
      !manualOrder || index === visibleTasks.length - 1,
      "task-action--move",
    ),
    createActionButton(
      "drag",
      task.id,
      "⠿",
      `Faire glisser : ${task.title}`,
      !manualOrder,
      "task-action--drag",
    ),
    createActionButton("edit", task.id, "✎", `Modifier : ${task.title}`),
    createActionButton(
      "delete",
      task.id,
      "×",
      `Supprimer : ${task.title}`,
      false,
      "task-action--delete",
    ),
  );
  item.append(checkbox, body, actions);
  return item;
}

/**
 * Crée un bouton d'action accessible associé à une tâche.
 */
function createActionButton(action, id, label, accessibleName, disabled, extraClass = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `task-action ${extraClass}`.trim();
  button.dataset.action = action;
  button.dataset.id = id;
  button.textContent = label;
  button.setAttribute("aria-label", accessibleName);
  button.disabled = disabled;
  if (action === "drag") button.title = "Glisser pour réorganiser";
  return button;
}

/**
 * Déplace une tâche d'une place avec les commandes clavier à l'écran.
 */
function moveTaskBy(taskId, direction) {
  const visible = getVisibleTasks();
  const visibleIndex = visible.findIndex((task) => task.id === taskId);
  const target = visible[visibleIndex + direction];
  if (!target || $("#sort-select").value !== "manuel") return;
  reorderTask(taskId, target.id, direction > 0);
}

/**
 * Réordonne les données sous-jacentes à partir d'une cible visible.
 */
function reorderTask(sourceId, targetId, afterTarget) {
  if (sourceId === targetId || $("#sort-select").value !== "manuel") return;
  const sourceIndex = tasks.findIndex((task) => task.id === sourceId);
  const targetIndex = tasks.findIndex((task) => task.id === targetId);
  if (sourceIndex < 0 || targetIndex < 0) return;
  const [moved] = tasks.splice(sourceIndex, 1);
  let insertionIndex = targetIndex + (afterTarget ? 1 : 0);
  if (sourceIndex < insertionIndex) insertionIndex -= 1;
  tasks.splice(insertionIndex, 0, moved);
  persistTasks();
  renderApplication();
}

/**
 * Commence le déplacement tactile ou souris depuis la poignée dédiée.
 */
function handleDragStart(event) {
  const handle = event.target.closest("[data-action='drag']");
  if (!handle || handle.disabled || $("#sort-select").value !== "manuel") return;
  const card = handle.closest(".task-card");
  dragState = {
    id: handle.dataset.id,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    moved: false,
  };
  card.classList.add("is-dragging");
  handle.setPointerCapture(event.pointerId);
  event.preventDefault();
}

/**
 * Repère la carte survolée pendant un déplacement de tâche.
 */
function handleDragMove(event) {
  if (!dragState || dragState.pointerId !== event.pointerId) return;
  if (Math.hypot(event.clientX - dragState.startX, event.clientY - dragState.startY) > 7) {
    dragState.moved = true;
  }
  $$(".task-card.is-drop-target", $("#task-list")).forEach((card) =>
    card.classList.remove("is-drop-target"),
  );
  if (!dragState.moved) return;
  const target = document.elementFromPoint(event.clientX, event.clientY)?.closest(".task-card");
  if (target && target.dataset.id !== dragState.id) target.classList.add("is-drop-target");
}

/**
 * Termine le déplacement puis enregistre le nouvel ordre.
 */
function handleDragEnd(event) {
  if (!dragState || dragState.pointerId !== event.pointerId) return;
  const target = dragState.moved
    ? document.elementFromPoint(event.clientX, event.clientY)?.closest(".task-card")
    : null;
  const sourceId = dragState.id;
  const targetId = target?.dataset.id;
  const afterTarget = target
    ? event.clientY > target.getBoundingClientRect().top + target.getBoundingClientRect().height / 2
    : false;
  clearDragState();
  if (targetId) reorderTask(sourceId, targetId, afterTarget);
}

/**
 * Retire les styles temporaires de glisser-déposer.
 */
function clearDragState() {
  $$(".task-card.is-dragging, .task-card.is-drop-target", $("#task-list")).forEach((card) => {
    card.classList.remove("is-dragging", "is-drop-target");
  });
  dragState = null;
}

/**
 * Détermine si une tâche non terminée a dépassé sa date limite.
 */
function isOverdue(task) {
  return Boolean(!task.completed && task.dueDate && task.dueDate < getTodayString());
}

/**
 * Renvoie la date locale d'aujourd'hui au format YYYY-MM-DD.
 */
function getTodayString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/**
 * Formate une date de tâche en français sans décalage de fuseau horaire.
 */
function formatDate(value) {
  if (!isValidDate(value)) return value;
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(
    new Date(year, month - 1, day),
  );
}

/**
 * Formate un rappel local avec la date et l'heure choisies.
 */
function formatReminderDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/**
 * Télécharge les tâches et catégories en tant que sauvegarde JSON.
 */
function exportTasks() {
  const data = {
    format: "essentiel",
    version: 1,
    exportedAt: new Date().toISOString(),
    tasks,
    customCategories: categories.slice(DEFAULT_CATEGORIES.length),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `essentiel-sauvegarde-${getTodayString()}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast("Ta sauvegarde JSON est prête.");
}

/**
 * Importe un fichier uniquement après validation complète de sa structure.
 */
async function importTasks(event) {
  const input = event.currentTarget;
  const file = input.files?.[0];
  if (!file) return;

  try {
    if (file.size > 2_000_000) throw new RangeError("Le fichier dépasse la limite de 2 Mo.");
    const data = JSON.parse(await file.text());
    if (
      !data ||
      typeof data !== "object" ||
      !Array.isArray(data.tasks) ||
      !data.tasks.every(isValidTask) ||
      new Set(data.tasks.map((task) => task.id)).size !== data.tasks.length ||
      (data.customCategories !== undefined &&
        (!Array.isArray(data.customCategories) || !data.customCategories.every(isValidCategory)))
    ) {
      throw new TypeError("Le format de sauvegarde ou une tâche est invalide.");
    }
    if (!window.confirm("Cette sauvegarde remplacera les tâches de cet appareil. Continuer ?"))
      return;

    const importedCategories = data.customCategories || [];
    const names = new Set(DEFAULT_CATEGORIES.map((item) => item.name.toLocaleLowerCase("fr")));
    const uniqueCategories = importedCategories.filter((item) => {
      const key = item.name.toLocaleLowerCase("fr");
      if (names.has(key)) return false;
      names.add(key);
      return true;
    });

    tasks = data.tasks;
    categories = [...DEFAULT_CATEGORIES, ...uniqueCategories];
    const tasksSaved = persistTasks();
    const categoriesSaved = writeStorage(STORAGE_KEYS.categories, JSON.stringify(uniqueCategories));
    if (!tasksSaved || !categoriesSaved) {
      showToast("Import effectué en mémoire, mais la sauvegarde locale a échoué.");
      return;
    }
    renderCategoryOptions();
    renderApplication();
    showToast(
      `${tasks.length} tâche${tasks.length === 1 ? "" : "s"} importée${tasks.length === 1 ? "" : "s"}.`,
    );
  } catch (error) {
    console.warn("Import de sauvegarde impossible.", error);
    showToast(
      error instanceof SyntaxError
        ? "Ce fichier ne contient pas un JSON valide."
        : error instanceof RangeError
          ? "Le fichier est trop volumineux (maximum 2 Mo)."
          : "Cette sauvegarde est invalide ou impossible à lire.",
    );
  } finally {
    input.value = "";
  }
}

/**
 * Enregistre le service worker pour rendre l'application disponible hors ligne.
 */
function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    showToast("Le mode hors ligne n’est pas pris en charge par ce navigateur.");
    return;
  }
  navigator.serviceWorker.register("./service-worker.js").catch((error) => {
    console.warn("Enregistrement du service worker impossible.", error);
    showToast("Le mode hors ligne n’a pas pu être activé.");
  });
}

/**
 * Met à jour le bouton selon la prise en charge et l'autorisation du navigateur.
 */
function updateNotificationButton() {
  const button = $("#notification-button");
  const label = $(".notification-label", button);
  if (!("Notification" in window)) {
    label.textContent = "Rappels à l’écran";
    button.setAttribute("aria-label", "Les rappels apparaîtront dans l’application");
    button.setAttribute("aria-pressed", "false");
    return;
  }

  const enabled = Notification.permission === "granted";
  label.textContent = enabled ? "Rappels activés" : "Activer les rappels";
  button.setAttribute(
    "aria-label",
    enabled ? "Notifications de rappel activées" : "Activer les notifications de rappel",
  );
  button.setAttribute("aria-pressed", String(enabled));
}

/**
 * Demande l'autorisation système uniquement après une action explicite.
 */
async function handleNotificationPermission() {
  if (!("Notification" in window)) {
    showToast(
      "Les rappels visuels restent disponibles, mais ce navigateur ne prend pas en charge les notifications système.",
    );
    return;
  }
  if (Notification.permission === "granted") {
    showToast("Les notifications de rappel sont activées.");
    return;
  }

  try {
    const permission = await Notification.requestPermission();
    updateNotificationButton();
    showToast(
      permission === "granted"
        ? "Notifications activées. Les rappels fonctionnent tant qu’Essentiel est ouverte."
        : "Autorisation refusée : les rappels s’afficheront dans l’application.",
    );
  } catch (error) {
    console.warn("La demande d'autorisation de notification a échoué.", error);
    showToast("Impossible d’activer les notifications système dans ce navigateur.");
  }
}

/**
 * Déclenche les rappels échus depuis l'ouverture actuelle de l'application.
 */
async function checkDueReminders() {
  const now = Date.now();
  const dueTasks = tasks.filter((task) => {
    if (!task.reminderAt || task.remindedAt) return false;
    const reminderTime = new Date(task.reminderAt).getTime();
    return reminderTime >= appStartedAt && reminderTime <= now;
  });
  if (dueTasks.length === 0) return;

  const activeReminders = dueTasks.filter((task) => !task.completed);
  dueTasks.forEach((task) => {
    task.remindedAt = task.completed ? "skipped" : new Date(now).toISOString();
  });
  persistTasks();
  renderApplication();

  if (activeReminders.length === 0) return;
  if ("Notification" in window && Notification.permission === "granted") {
    for (const task of activeReminders) {
      await sendReminderNotification(task);
    }
    return;
  }

  showToast(
    activeReminders.length === 1
      ? `Rappel : ${activeReminders[0].title}`
      : `${activeReminders.length} rappels : ${activeReminders.map((task) => task.title).join(" · ")}`,
  );
}

/**
 * Envoie une notification système ou affiche un rappel de secours.
 */
async function sendReminderNotification(task) {
  const title = `Rappel : ${task.title}`;
  const options = {
    body: task.description || "C’est le moment de t’occuper de cette tâche.",
    icon: "./app-icon.svg",
    tag: `rappel-${task.id}`,
    data: { url: "./" },
  };

  try {
    if ("serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(title, options);
      return;
    }

    const notification = new Notification(title, options);
    notification.onclick = () => window.focus();
  } catch (error) {
    console.warn("La notification système n'a pas pu être affichée.", error);
    showToast(title);
  }
}

/**
 * Lance l'installation native si le navigateur a proposé l'invite PWA.
 */
async function installApplication() {
  if (!installPrompt) {
    showToast(
      "Pour installer l’application, ouvre le menu de ton navigateur puis choisis « Ajouter à l’écran d’accueil ».",
    );
    return;
  }
  installPrompt.prompt();
  const result = await installPrompt.userChoice;
  if (result.outcome === "accepted") showToast("Installation en cours.");
  installPrompt = null;
  $("#install-button").hidden = true;
}

/**
 * Affiche une notification temporaire, éventuellement avec l'action Annuler.
 */
function showToast(message, canUndo = false) {
  const toast = $("#toast");
  $("#toast-message").textContent = message;
  $("#undo-button").hidden = !canUndo;
  toast.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(hideToast, canUndo ? 8000 : 4200);
}

/**
 * Ferme la notification et invalide l'action d'annulation expirée.
 */
function hideToast() {
  $("#toast").hidden = true;
  window.clearTimeout(toastTimer);
  undoState = null;
}

/**
 * Met à jour un message de formulaire avec son état de réussite éventuel.
 */
function setFormMessage(element, message, state = "error") {
  element.textContent = message;
  if (message) element.dataset.state = state;
  else delete element.dataset.state;
}
