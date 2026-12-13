export const TASKS_STORAGE_KEY = "todo-pro-tasks-v1";
export const THEME_STORAGE_KEY = "todo-pro-theme-v1";

/**
 * Anciennes catégories par défaut qui ont été supprimées.
 * Toute tâche stockée avec l'une de ces catégories est migrée vers "Autre".
 */
export const OLD_DEFAULT_CATEGORIES = ["Personnel", "Travail", "Études", "Bien-être"];

/**
 * Catégorie de remplacement pour les tâches dont la catégorie d'origine n'existe plus.
 */
export const FALLBACK_CATEGORY = "Autre";

/**
 * Exécute une lecture dans localStorage et transforme les erreurs en valeur sûre.
 * @param {string} key Clé à lire.
 * @returns {string|null} Texte sauvegardé ou null.
 */
export function readStorage(key) {
  if (typeof localStorage === "undefined") {
    return null;
  }

  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.warn(`Lecture impossible pour la clé « ${key} ».`, error);
    return null;
  }
}

/**
 * Enregistre une valeur texte dans localStorage.
 * @param {string} key Clé à enregistrer.
 * @param {string} value Valeur à sauvegarder.
 * @returns {boolean} Vrai si l'enregistrement a réussi.
 */
export function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (error) {
    console.warn(`Écriture impossible pour la clé « ${key} ».`, error);
    return false;
  }
}

/**
 * Charge les tâches depuis localStorage.
 * @returns {Array<object>} Liste valide de tâches.
 */
/**
 * Charge les tâches depuis localStorage.
 * Les tâches dont la catégorie fait partie des anciennes catégories par défaut
 * (Personnel, Travail, Études, Bien-être) sont migrées vers la catégorie "Autre"
 * afin qu'aucune tâche ne soit perdue.
 * @returns {Array<object>} Liste valide de tâches.
 */
export function loadTasks() {
  const rawValue = readStorage(TASKS_STORAGE_KEY);
  if (!rawValue) {
    return [];
  }

  try {
    const tasks = JSON.parse(rawValue);
    if (!Array.isArray(tasks)) {
      return [];
    }

    const migratedTasks = tasks.map((task) => {
      if (OLD_DEFAULT_CATEGORIES.includes(task.category)) {
        return { ...task, category: FALLBACK_CATEGORY };
      }
      return task;
    });

    return migratedTasks.filter(isValidTask);
  } catch (error) {
    console.warn("Les tâches sauvegardées sont corrompues.", error);
    return [];
  }
}

/**
 * Vérifie qu'une tâche contient les champs essentiels.
 * @param {unknown} task Valeur à vérifier.
 * @returns {boolean} Vrai si la tâche est utilisable.
 */
export function isValidTask(task) {
  return Boolean(
    task &&
    typeof task === "object" &&
    typeof task.id === "string" &&
    typeof task.title === "string" &&
    typeof task.category === "string" &&
    typeof task.completed === "boolean",
  );
}

/**
 * Sauvegarde les tâches dans localStorage.
 * @param {Array<object>} tasks Tâches à sauvegarder.
 * @returns {boolean} Vrai si l'enregistrement a réussi.
 */
export function saveTasks(tasks) {
  return writeStorage(TASKS_STORAGE_KEY, JSON.stringify(tasks));
}

/**
 * Charge le thème préféré depuis localStorage.
 * @returns {"light"|"dark"} Thème mémorisé ou thème clair par défaut.
 */
export function loadTheme() {
  const savedTheme = readStorage(THEME_STORAGE_KEY);
  return savedTheme === "dark" ? "dark" : "light";
}

/**
 * Mémorise le thème choisi.
 * @param {"light"|"dark"} theme Thème à enregistrer.
 * @returns {boolean} Vrai si l'enregistrement a réussi.
 */
export function saveTheme(theme) {
  return writeStorage(THEME_STORAGE_KEY, theme);
}
