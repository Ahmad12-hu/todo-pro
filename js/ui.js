import { findCategory, getCategoryGroups } from "./categories.js";
import { isTaskOverdue } from "./tasks.js";
import { countTasksByCategory } from "./filters.js";

/**
 * Aligne les éléments de la page avec les données actuelles.
 * @param {Document} documentReference Document à mettre à jour.
 * @param {Array<object>} tasks Tâches actuelles.
 * @param {Array<object>} visibleTasks Tâches après application des filtres.
 * @returns {void}
 */
export function renderApplication(documentReference, tasks, visibleTasks) {
  renderTaskList(documentReference, visibleTasks);
  renderCounters(documentReference, tasks, visibleTasks);
}

/**
 * Remplit les deux listes de catégories avec les optgroup.
 * @param {Document} documentReference Document à mettre à jour.
 * @returns {void}
 */
export function renderCategorySelects(documentReference, tasks = []) {
  const formSelect = documentReference.querySelector("#task-category");
  const filterSelect = documentReference.querySelector("#category-filter");

  for (const select of [formSelect, filterSelect]) {
    if (!select) {
      continue;
    }

    if (select === filterSelect) {
      select.replaceChildren(createCategoryOption("toutes", "Toutes les catégories"));
    } else {
      select.replaceChildren(createCategoryOption("", "Choisir une catégorie"));
    }
  }

  for (const [groupName, categories] of getCategoryGroups()) {
    const formGroup = documentReference.createElement("optgroup");
    formGroup.label = groupName;

    const filterGroup = documentReference.createElement("optgroup");
    filterGroup.label = groupName;

    for (const category of categories) {
      formGroup.append(createCategoryOption(category.nom, `${category.icone} ${category.nom}`));
      const categoryCount = countTasksByCategory(tasks).get(category.nom) || 0;
      filterGroup.append(
        createCategoryOption(category.nom, `${category.icone} ${category.nom} (${categoryCount})`),
      );
    }

    formSelect.append(formGroup);
    filterSelect.append(filterGroup);
  }

  renderCategoryDialogGroups(documentReference);
}

/**
 * Crée une option HTML simple.
 * @param {string} value Valeur envoyée au formulaire.
 * @param {string} label Texte affiché.
 * @returns {HTMLOptionElement} Option HTML.
 */
export function createCategoryOption(value, label) {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = label;
  return option;
}

/**
 * Remplit la liste des groupes disponibles dans la fenêtre de création.
 * @param {Document} documentReference Document à mettre à jour.
 * @returns {void}
 */
export function renderCategoryDialogGroups(documentReference) {
  const groupSelect = documentReference.querySelector("#category-group");
  if (!groupSelect) {
    return;
  }

  groupSelect.replaceChildren(createCategoryOption("", "Choisir un groupe"));
  for (const groupName of getCategoryGroups().keys()) {
    groupSelect.append(createCategoryOption(groupName, groupName));
  }
}

/**
 * Affiche toutes les tâches dans la liste HTML.
 * @param {Document} documentReference Document à mettre à jour.
 * @param {Array<object>} visibleTasks Tâches visibles.
 * @returns {void}
 */
export function renderTaskList(documentReference, visibleTasks) {
  const list = documentReference.querySelector("#task-list");
  const emptyState = documentReference.querySelector("#empty-state");

  list.replaceChildren();
  emptyState.hidden = visibleTasks.length > 0;

  for (const task of visibleTasks) {
    list.append(createTaskCard(documentReference, task));
  }
}

/**
 * Construit une carte HTML pour une tâche.
 * @param {Document} documentReference Document à mettre à jour.
 * @param {object} task Tâche à afficher.
 * @returns {HTMLLIElement} Élément de liste représentant la tâche.
 */
export function createTaskCard(documentReference, task) {
  const item = documentReference.createElement("li");
  item.className = "task-card";
  item.dataset.taskId = task.id;
  item.dataset.completed = String(task.completed);
  item.dataset.overdue = String(isTaskOverdue(task));

  const checkbox = documentReference.createElement("input");
  checkbox.className = "task-checkbox";
  checkbox.type = "checkbox";
  checkbox.checked = task.completed;
  checkbox.dataset.action = "toggle";
  checkbox.dataset.taskId = task.id;
  checkbox.setAttribute(
    "aria-label",
    `${task.completed ? "Marquer comme à faire" : "Marquer comme terminée"} : ${task.title}`,
  );

  const content = documentReference.createElement("div");
  content.className = "task-card__content";

  const titleRow = documentReference.createElement("div");
  titleRow.className = "task-card__title-row";

  const title = documentReference.createElement("h3");
  title.className = "task-card__title";
  title.textContent = task.title;
  titleRow.append(title);
  titleRow.append(createPriorityBadge(documentReference, task.priority));

  const meta = documentReference.createElement("div");
  meta.className = "task-card__meta";
  meta.append(createCategoryBadge(documentReference, task.category));

  if (task.dueDate) {
    meta.append(createDueDateBadge(documentReference, task.dueDate));
  }

  if (isTaskOverdue(task)) {
    meta.append(createOverdueBadge(documentReference));
  }

  content.append(titleRow, meta);

  if (task.notes) {
    const notes = documentReference.createElement("p");
    notes.className = "task-card__notes";
    notes.textContent = task.notes;
    content.append(notes);
  }

  const actions = documentReference.createElement("div");
  actions.className = "task-card__actions";

  const editButton = documentReference.createElement("button");
  editButton.type = "button";
  editButton.className = "task-action";
  editButton.dataset.action = "edit";
  editButton.dataset.taskId = task.id;
  editButton.setAttribute("aria-label", `Modifier la tâche : ${task.title}`);
  editButton.textContent = "✎";

  const deleteButton = documentReference.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "task-action task-action--delete";
  deleteButton.dataset.action = "delete";
  deleteButton.dataset.taskId = task.id;
  deleteButton.setAttribute("aria-label", `Supprimer la tâche : ${task.title}`);
  deleteButton.textContent = "×";

  actions.append(editButton, deleteButton);
  item.append(checkbox, content, actions);
  return item;
}

/**
 * Crée le badge de priorité.
 * @param {Document} documentReference Document à utiliser.
 * @param {string} priority Priorité de la tâche.
 * @returns {HTMLSpanElement} Badge de priorité.
 */
export function createPriorityBadge(documentReference, priority) {
  const badge = documentReference.createElement("span");
  badge.className = `priority-badge priority-badge--${priority}`;
  badge.textContent = `Priorité ${priority}`;
  return badge;
}

/**
 * Crée le badge coloré d'une catégorie.
 * @param {Document} documentReference Document à utiliser.
 * @param {string} categoryName Nom de catégorie.
 * @returns {HTMLSpanElement} Badge de catégorie.
 */
export function createCategoryBadge(documentReference, categoryName) {
  const badge = documentReference.createElement("span");
  const category = findCategory(categoryName);
  badge.className = "task-badge";
  badge.textContent = `${category?.icone || "•"} ${categoryName}`;
  badge.style.backgroundColor = category?.couleur || "#697386";
  badge.style.color = getReadableTextColor(category?.couleur || "#697386");
  return badge;
}

/**
 * Choisit une couleur de texte lisible sur une couleur de fond.
 * @param {string} hexadecimal Couleur au format hexadécimal.
 * @returns {string} Couleur noire ou blanche.
 */
export function getReadableTextColor(hexadecimal) {
  const normalized = hexadecimal.replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(normalized)) {
    return "#ffffff";
  }

  const red = Number.parseInt(normalized.slice(0, 2), 16);
  const green = Number.parseInt(normalized.slice(2, 4), 16);
  const blue = Number.parseInt(normalized.slice(4, 6), 16);
  const luminance = (red * 299 + green * 587 + blue * 114) / 1000;
  return luminance > 150 ? "#111827" : "#ffffff";
}

/**
 * Crée un badge lisible pour une date d'échéance.
 * @param {Document} documentReference Document à utiliser.
 * @param {string} dueDate Date au format YYYY-MM-DD.
 * @returns {HTMLSpanElement} Badge de date.
 */
export function createDueDateBadge(documentReference, dueDate) {
  const badge = documentReference.createElement("span");
  badge.className = "task-badge";
  badge.textContent = `Échéance : ${formatDate(dueDate)}`;
  return badge;
}

/**
 * Crée un badge pour signaler une tâche en retard.
 * @param {Document} documentReference Document à utiliser.
 * @returns {HTMLSpanElement} Badge de retard.
 */
export function createOverdueBadge(documentReference) {
  const badge = documentReference.createElement("span");
  badge.className = "overdue-badge";
  badge.textContent = "En retard";
  return badge;
}

/**
 * Transforme une date ISO en texte lisible en français.
 * @param {string} dueDate Date au format YYYY-MM-DD.
 * @returns {string} Date formatée.
 */
export function formatDate(dueDate) {
  const date = new Date(`${dueDate}T12:00:00`);
  if (Number.isNaN(date.getTime())) {
    return dueDate;
  }

  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

/**
 * Met à jour les compteurs et la barre de progression.
 * @param {Document} documentReference Document à mettre à jour.
 * @param {Array<object>} tasks Toutes les tâches.
 * @param {Array<object>} visibleTasks Tâches visibles.
 * @returns {void}
 */
export function renderCounters(documentReference, tasks, visibleTasks) {
  const remaining = tasks.filter((task) => !task.completed).length;
  const completed = tasks.length - remaining;
  const percentage = tasks.length === 0 ? 0 : Math.round((completed / tasks.length) * 100);

  documentReference.querySelector("#remaining-count").textContent =
    `${remaining} tâche${remaining > 1 ? "s" : ""} restante${remaining > 1 ? "s" : ""}`;
  documentReference.querySelector("#progress-percentage").textContent = `${percentage} %`;

  const progress = documentReference.querySelector("#task-progress");
  progress.value = percentage;
  progress.textContent = `${percentage} %`;

  documentReference.querySelector("#task-count").textContent = `(${tasks.length})`;
  documentReference.querySelector("#visible-task-count").textContent =
    `${visibleTasks.length} tâche${visibleTasks.length > 1 ? "s" : ""} affichée${visibleTasks.length > 1 ? "s" : ""}`;
  documentReference.querySelector("#clear-completed-button").disabled = completed === 0;
}
