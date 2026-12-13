/**
 * Applique la recherche et tous les filtres à une liste de tâches.
 * @param {Array<object>} tasks Toutes les tâches.
 * @param {{search: string, status: string, category: string, priority: string}} filters
 * @returns {Array<object>} Tâches correspondant aux critères.
 */
export function filterTasks(tasks, filters) {
  const search = filters.search.trim().toLocaleLowerCase("fr-FR");

  return tasks.filter((task) => {
    const searchableText = `${task.title} ${task.notes || ""}`.toLocaleLowerCase("fr-FR");
    const matchesSearch = search === "" || searchableText.includes(search);
    const matchesStatus =
      filters.status === "toutes" ||
      (filters.status === "a-faire" && !task.completed) ||
      (filters.status === "terminees" && task.completed);
    const matchesCategory = filters.category === "toutes" || task.category === filters.category;
    const matchesPriority = filters.priority === "toutes" || task.priority === filters.priority;

    return matchesSearch && matchesStatus && matchesCategory && matchesPriority;
  });
}

/**
 * Compte les tâches présentes dans chaque catégorie.
 * @param {Array<object>} tasks Toutes les tâches.
 * @returns {Map<string, number>} Nombre de tâches par catégorie.
 */
export function countTasksByCategory(tasks) {
  const counts = new Map();

  for (const task of tasks) {
    counts.set(task.category, (counts.get(task.category) || 0) + 1);
  }

  return counts;
}
