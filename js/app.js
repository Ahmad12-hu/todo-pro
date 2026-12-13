import {
  addCustomCategory,
  getCategoryGroups,
  getCategories,
  loadCustomCategories,
} from "./categories.js";
import { loadTasks, loadTheme, saveTasks, saveTheme } from "./storage.js";
import { clearCompletedTasks, createTask, deleteTask, toggleTask, updateTask } from "./tasks.js";
import { filterTasks } from "./filters.js";
import {
  createExportData,
  downloadJson,
  parseImportJson,
  saveImportedCategories,
} from "./export-import.js";
import { renderApplication, renderCategorySelects } from "./ui.js";

let tasks = loadTasks();

/**
 * Démarre l'application après le chargement complet du document.
 * @returns {void}
 */
function startApplication() {
  const taskForm = document.querySelector("#task-form");
  const taskList = document.querySelector("#task-list");
  const categoryDialog = document.querySelector("#category-dialog");
  const categoryForm = document.querySelector("#category-form");
  const categoryButton = document.querySelector("#new-category-button");
  const closeCategoryDialog = document.querySelector("#close-category-dialog");
  const cancelCategoryButton = document.querySelector("#cancel-category-button");
  const editTaskDialog = document.querySelector("#edit-task-dialog");
  const editTaskForm = document.querySelector("#edit-task-form");
  const closeEditTaskDialog = document.querySelector("#close-edit-task-dialog");
  const cancelEditTaskButton = document.querySelector("#cancel-edit-task-button");
  const themeToggle = document.querySelector("#theme-toggle");
  const clearCompletedButton = document.querySelector("#clear-completed-button");
  const clearCompletedDialog = document.querySelector("#clear-completed-dialog");
  const cancelClearButton = document.querySelector("#cancel-clear-button");
  const confirmClearButton = document.querySelector("#confirm-clear-button");
  const exportTasksButton = document.querySelector("#export-tasks-button");
  const importTasksInput = document.querySelector("#import-tasks-input");

  applyTheme(loadTheme());
  renderCategorySelects(document, tasks);
  renderCurrentView();

  taskForm.addEventListener("submit", handleTaskSubmission);
  taskList.addEventListener("change", handleTaskChange);
  taskList.addEventListener("click", handleTaskListClick);

  categoryButton.addEventListener("click", () => categoryDialog.showModal());
  closeCategoryDialog.addEventListener("click", () => categoryDialog.close());
  cancelCategoryButton.addEventListener("click", () => categoryDialog.close());
  categoryForm.addEventListener("submit", handleCategorySubmission);
  editTaskForm.addEventListener("submit", handleEditTaskSubmission);
  closeEditTaskDialog.addEventListener("click", () => editTaskDialog.close());
  cancelEditTaskButton.addEventListener("click", () => editTaskDialog.close());

  document.querySelector("#task-search").addEventListener("input", renderCurrentView);
  document.querySelector("#status-filter").addEventListener("change", renderCurrentView);
  document.querySelector("#category-filter").addEventListener("change", renderCurrentView);
  document.querySelector("#priority-filter").addEventListener("change", renderCurrentView);

  themeToggle.addEventListener("click", handleThemeToggle);
  clearCompletedButton.addEventListener("click", () => clearCompletedDialog.showModal());
  cancelClearButton.addEventListener("click", () => clearCompletedDialog.close());
  confirmClearButton.addEventListener("click", handleClearCompleted);
  exportTasksButton.addEventListener("click", handleExportTasks);
  importTasksInput.addEventListener("change", handleImportTasks);
}

/**
 * Ajoute une tâche à partir des données du formulaire.
 * @param {SubmitEvent} event Événement envoyé par le formulaire.
 * @returns {void}
 */
function handleTaskSubmission(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const formData = new FormData(form);
  const title = String(formData.get("title") || "").trim();
  const category = String(formData.get("category") || "");
  const priority = String(formData.get("priority") || "moyenne");
  const dueDate = String(formData.get("dueDate") || "");
  const notes = String(formData.get("notes") || "");
  const message = document.querySelector("#task-form-message");

  if (!title) {
    message.textContent = "Entre un titre pour la tâche.";
    message.dataset.state = "error";
    document.querySelector("#task-title").focus();
    return;
  }

  if (!getCategories().some((item) => item.nom === category)) {
    message.textContent = "Choisis une catégorie.";
    message.dataset.state = "error";
    document.querySelector("#task-category").focus();
    return;
  }

  tasks = [...tasks, createTask({ title, category, priority, dueDate, notes })];
  persistTasks();
  renderCategorySelects(document, tasks);
  renderCurrentView();
  form.reset();
  message.textContent = "Tâche ajoutée.";
  message.dataset.state = "success";
  document.querySelector("#task-title").focus();
}

/**
 * Réagit au cochage ou décochage d'une tâche.
 * @param {Event} event Événement change.
 * @returns {void}
 */
function handleTaskChange(event) {
  if (!(event.target instanceof HTMLInputElement) || event.target.dataset.action !== "toggle") {
    return;
  }

  tasks = toggleTask(tasks, event.target.dataset.taskId);
  persistTasks();
  renderCategorySelects(document, tasks);
  renderCurrentView();
}

/**
 * Réagit à un clic sur le bouton de suppression d'une tâche.
 * @param {MouseEvent} event Événement de clic.
 * @returns {void}
 */
function handleTaskListClick(event) {
  const button = event.target.closest("[data-action]");
  if (!button) {
    return;
  }

  if (button.dataset.action === "edit") {
    openEditTaskDialog(button.dataset.taskId);
    return;
  }

  if (button.dataset.action !== "delete") {
    return;
  }

  if (!window.confirm("Supprimer cette tâche ?")) {
    return;
  }

  tasks = deleteTask(tasks, button.dataset.taskId);
  persistTasks();
  renderCategorySelects(document, tasks);
  renderCurrentView();
}

/**
 * Ouvre la fenêtre de modification et remplit ses champs.
 * @param {string} taskId Identifiant de la tâche à modifier.
 * @returns {void}
 */
function openEditTaskDialog(taskId) {
  const task = tasks.find((item) => item.id === taskId);
  if (!task) {
    return;
  }

  const categorySelect = document.querySelector("#edit-task-category");
  categorySelect.replaceChildren();

  for (const [groupName, categories] of getCategoryGroups()) {
    const group = document.createElement("optgroup");
    group.label = groupName;
    for (const category of categories) {
      const option = document.createElement("option");
      option.value = category.nom;
      option.textContent = `${category.icone} ${category.nom}`;
      group.append(option);
    }
    categorySelect.append(group);
  }

  document.querySelector("#edit-task-id").value = task.id;
  document.querySelector("#edit-task-title").value = task.title;
  categorySelect.value = task.category;
  document.querySelector("#edit-task-priority").value = task.priority;
  document.querySelector("#edit-task-due-date").value = task.dueDate || "";
  document.querySelector("#edit-task-notes").value = task.notes || "";
  document.querySelector("#edit-task-form-message").textContent = "";
  document.querySelector("#edit-task-dialog").showModal();
  document.querySelector("#edit-task-title").focus();
}

/**
 * Enregistre les modifications apportées à une tâche.
 * @param {SubmitEvent} event Événement envoyé par le formulaire.
 * @returns {void}
 */
function handleEditTaskSubmission(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const formData = new FormData(form);
  const taskId = String(formData.get("id") || "");
  const title = String(formData.get("title") || "").trim();
  const category = String(formData.get("category") || "");
  const priority = String(formData.get("priority") || "moyenne");
  const dueDate = String(formData.get("dueDate") || "");
  const notes = String(formData.get("notes") || "");
  const message = document.querySelector("#edit-task-form-message");

  if (!title) {
    message.textContent = "Entre un titre pour la tâche.";
    document.querySelector("#edit-task-title").focus();
    return;
  }

  tasks = updateTask(tasks, taskId, { title, category, priority, dueDate, notes });
  persistTasks();
  renderCategorySelects(document, tasks);
  renderCurrentView();
  document.querySelector("#edit-task-dialog").close();
}

/**
 * Crée une catégorie personnalisée à partir du formulaire.
 * @param {SubmitEvent} event Événement envoyé par le formulaire.
 * @returns {void}
 */
function handleCategorySubmission(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const formData = new FormData(form);
  const category = {
    nom: String(formData.get("name") || "").trim(),
    groupe: String(formData.get("group") || ""),
    couleur: String(formData.get("color") || "#6366f1"),
    icone: String(formData.get("icon") || ""),
  };
  const result = addCustomCategory(category);
  const message = document.querySelector("#category-form-message");
  message.textContent = result.message;
  message.dataset.state = result.ok ? "success" : "error";

  if (result.ok) {
    renderCategorySelects(document, tasks);
    form.reset();
  }
}

/**
 * Lit les critères affichés dans les contrôles de filtrage.
 * @returns {{search: string, status: string, category: string, priority: string}}
 */
function getCurrentFilters() {
  return {
    search: document.querySelector("#task-search").value,
    status: document.querySelector("#status-filter").value,
    category: document.querySelector("#category-filter").value,
    priority: document.querySelector("#priority-filter").value,
  };
}

/**
 * Rafraîchit la liste selon les filtres puis rend compteurs et progression.
 * @returns {void}
 */
function renderCurrentView() {
  const selectedCategory = document.querySelector("#category-filter").value;
  renderCategorySelects(document, tasks);
  document.querySelector("#category-filter").value = selectedCategory;
  const visibleTasksAfterCategoryUpdate = filterTasks(tasks, getCurrentFilters());
  renderApplication(document, tasks, visibleTasksAfterCategoryUpdate);
}

/**
 * Active ou désactive le thème sombre.
 * @returns {void}
 */
function handleThemeToggle() {
  const isDark = document.documentElement.dataset.theme === "dark";
  applyTheme(isDark ? "light" : "dark");
}

/**
 * Applique un thème, met à jour le bouton et mémorise le choix.
 * @param {"light"|"dark"} theme Thème à afficher.
 * @returns {void}
 */
function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";

  const toggle = document.querySelector("#theme-toggle");
  toggle.setAttribute("aria-pressed", String(isDark));
  toggle.setAttribute("aria-label", isDark ? "Activer le thème clair" : "Activer le thème sombre");
  toggle.querySelector(".button__label").textContent = isDark ? "Thème clair" : "Thème sombre";
  document.querySelector('meta[name="theme-color"]').content = isDark ? "#111827" : "#f4f6fb";
  saveTheme(isDark ? "dark" : "light");
}

/**
 * Supprime toutes les tâches terminées après confirmation.
 * @returns {void}
 */
function handleClearCompleted() {
  tasks = clearCompletedTasks(tasks);
  persistTasks();
  renderCategorySelects(document, tasks);
  renderCurrentView();
  document.querySelector("#clear-completed-dialog").close();
}

/**
 * Exporte toutes les tâches et catégories personnalisées dans un fichier JSON.
 * @returns {void}
 */
function handleExportTasks() {
  const exportData = createExportData(tasks, loadCustomCategories());
  downloadJson(exportData);
  document.querySelector("#task-list-announcement").textContent = "Le fichier JSON a été créé.";
}

/**
 * Importe un fichier JSON après confirmation de l'utilisateur.
 * @param {Event} event Événement change du champ fichier.
 * @returns {Promise<void>} Promesse résolue après l'import.
 */
async function handleImportTasks(event) {
  const file = event.target.files?.[0];
  if (!file) {
    return;
  }

  const message = document.querySelector("#task-list-announcement");

  try {
    const jsonText = await file.text();
    const result = parseImportJson(jsonText);

    if (!result.ok) {
      message.textContent = result.message;
      event.target.value = "";
      return;
    }

    const shouldReplace = window.confirm(
      "Importer ce fichier remplacera les tâches actuelles. Continuer ?",
    );
    if (!shouldReplace) {
      event.target.value = "";
      return;
    }

    tasks = result.tasks;
    persistTasks();
    saveImportedCategories(result.customCategories);
    renderCategorySelects(document, tasks);
    renderCurrentView();
    message.textContent = `${tasks.length} tâche${tasks.length > 1 ? "s" : ""} importée${tasks.length > 1 ? "s" : ""}.`;
  } catch (error) {
    console.warn("Impossible de lire le fichier d'import.", error);
    message.textContent = "Impossible de lire ce fichier.";
  } finally {
    event.target.value = "";
  }
}

/**
 * Sauvegarde les tâches et affiche un avertissement si l'enregistrement échoue.
 * @returns {void}
 */
function persistTasks() {
  if (!saveTasks(tasks)) {
    document.querySelector("#task-list-announcement").textContent =
      "Les tâches ont changé, mais elles n’ont pas pu être sauvegardées.";
  }
}

startApplication();
