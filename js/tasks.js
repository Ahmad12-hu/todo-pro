/**
 * Crée une nouvelle tâche avec les valeurs du formulaire.
 * @param {{title: string, category: string, priority: string, dueDate: string, notes: string}} formData
 * @returns {object} Nouvelle tâche.
 */
export function createTask(formData) {
  return {
    id: createTaskId(),
    title: formData.title.trim(),
    category: formData.category,
    priority: formData.priority,
    dueDate: formData.dueDate,
    notes: formData.notes.trim(),
    completed: false,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Génère un identifiant unique pour une tâche.
 * @returns {string} Identifiant unique.
 */
export function createTaskId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * Inverse l'état terminé d'une tâche.
 * @param {Array<object>} tasks Liste actuelle.
 * @param {string} taskId Identifiant recherché.
 * @returns {Array<object>} Nouvelle liste sans modifier l'ancienne.
 */
export function toggleTask(tasks, taskId) {
  return tasks.map((task) => (task.id === taskId ? { ...task, completed: !task.completed } : task));
}

/**
 * Supprime une tâche de la liste.
 * @param {Array<object>} tasks Liste actuelle.
 * @param {string} taskId Identifiant recherché.
 * @returns {Array<object>} Nouvelle liste sans la tâche supprimée.
 */
export function deleteTask(tasks, taskId) {
  return tasks.filter((task) => task.id !== taskId);
}

/**
 * Supprime toutes les tâches terminées.
 * @param {Array<object>} tasks Liste actuelle.
 * @returns {Array<object>} Liste conservant uniquement les tâches à faire.
 */
export function clearCompletedTasks(tasks) {
  return tasks.filter((task) => !task.completed);
}

/**
 * Modifie une tâche existante sans changer son identifiant ni son état terminé.
 * @param {Array<object>} tasks Liste actuelle.
 * @param {string} taskId Identifiant de la tâche à modifier.
 * @param {{title: string, category: string, priority: string, dueDate: string, notes: string}} updates
 * @returns {Array<object>} Nouvelle liste avec la tâche mise à jour.
 */
export function updateTask(tasks, taskId, updates) {
  return tasks.map((task) =>
    task.id === taskId
      ? {
          ...task,
          title: updates.title.trim(),
          category: updates.category,
          priority: updates.priority,
          dueDate: updates.dueDate,
          notes: updates.notes.trim(),
          updatedAt: new Date().toISOString(),
        }
      : task,
  );
}

/**
 * Indique si une tâche n'est pas terminée et dont l'échéance est passée.
 * @param {object} task Tâche à analyser.
 * @param {Date} todayDate Date utilisée pour la comparaison.
 * @returns {boolean} Vrai si la tâche est en retard.
 */
export function isTaskOverdue(task, todayDate = new Date()) {
  if (!task.dueDate || task.completed) {
    return false;
  }

  const dueDate = new Date(`${task.dueDate}T23:59:59`);
  return !Number.isNaN(dueDate.getTime()) && dueDate.getTime() < todayDate.getTime();
}
