import { CATEGORY_STORAGE_KEY, isValidCategory } from "./categories.js";
import { isValidTask } from "./storage.js";

export const EXPORT_FORMAT_VERSION = 1;

/**
 * Transforme les tâches et catégories en objet prêt pour l'export JSON.
 * @param {Array<object>} tasks Tâches à exporter.
 * @param {Array<object>} customCategories Catégories personnalisées à exporter.
 * @returns {{version: number, exportedAt: string, tasks: Array<object>, customCategories: Array<object>}}
 */
export function createExportData(tasks, customCategories) {
  return {
    version: EXPORT_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    tasks: tasks.map((task) => ({ ...task })),
    customCategories: customCategories.map((category) => ({ ...category })),
  };
}

/**
 * Télécharge les données de l'application dans un fichier JSON.
 * @param {object} exportData Objet JSON à exporter.
 * @returns {void}
 */
export function downloadJson(exportData) {
  const json = JSON.stringify(exportData, null, 2);
  const blob = new Blob([json], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `todo-pro-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/**
 * Lit, vérifie puis normalise un fichier JSON importé.
 * @param {string} jsonText Contenu texte du fichier.
 * @returns {{ok: boolean, message: string, tasks: Array<object>, customCategories: Array<object>}}
 */
export function parseImportJson(jsonText) {
  let parsedValue;

  try {
    parsedValue = JSON.parse(jsonText);
  } catch (error) {
    console.warn("Le fichier JSON n'est pas valide.", error);
    return {
      ok: false,
      message: "Ce fichier n’est pas un JSON valide.",
      tasks: [],
      customCategories: [],
    };
  }

  if (!parsedValue || typeof parsedValue !== "object") {
    return {
      ok: false,
      message: "Le fichier doit contenir un objet todo-pro.",
      tasks: [],
      customCategories: [],
    };
  }

  if (!Array.isArray(parsedValue.tasks)) {
    return {
      ok: false,
      message: "Le fichier ne contient pas une liste de tâches valide.",
      tasks: [],
      customCategories: [],
    };
  }

  const invalidTask = parsedValue.tasks.find((task) => !isValidTask(task));
  if (invalidTask) {
    return {
      ok: false,
      message: "Une tâche du fichier contient des données invalides.",
      tasks: [],
      customCategories: [],
    };
  }

  const customCategories = Array.isArray(parsedValue.customCategories)
    ? parsedValue.customCategories.filter((category) => isValidCategory(category))
    : [];

  return {
    ok: true,
    message: "Fichier JSON valide.",
    tasks: parsedValue.tasks,
    customCategories,
  };
}

/**
 * Sauvegarde les catégories personnalisées importées.
 * @param {Array<object>} customCategories Catégories à sauvegarder.
 * @returns {boolean} Vrai si l'enregistrement a réussi.
 */
export function saveImportedCategories(customCategories) {
  try {
    localStorage.setItem(CATEGORY_STORAGE_KEY, JSON.stringify(customCategories));
    return true;
  } catch (error) {
    console.warn("Impossible d’enregistrer les catégories importées.", error);
    return false;
  }
}
