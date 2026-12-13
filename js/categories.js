/**
 * Tableau unique contenant toutes les catégories disponibles.
 * Les langages de programmation sont regroupés par famille :
 * Web, Généralistes, Données et scripts, Autres.
 * Une catégorie "Autre" est ajoutée à la fin pour les cas non couverts.
 * Pour ajouter une catégorie : ajoute simplement un objet dans cette liste.
 */
export const CATEGORIES = [
  // Web
  { nom: "JavaScript", groupe: "Web", couleur: "#e7b91a", icone: "JS" },
  { nom: "TypeScript", groupe: "Web", couleur: "#3178c6", icone: "TS" },
  { nom: "HTML", groupe: "Web", couleur: "#e34c26", icone: "HT" },
  { nom: "CSS", groupe: "Web", couleur: "#087ea4", icone: "CS" },
  { nom: "PHP", groupe: "Web", couleur: "#777bb4", icone: "PH" },

  // Généralistes
  { nom: "Python", groupe: "Généralistes", couleur: "#3776ab", icone: "PY" },
  { nom: "Java", groupe: "Généralistes", couleur: "#e76f00", icone: "JV" },
  { nom: "C", groupe: "Généralistes", couleur: "#6a86a9", icone: "C" },
  { nom: "C++", groupe: "Généralistes", couleur: "#3d7bb4", icone: "C++" },
  { nom: "C#", groupe: "Généralistes", couleur: "#68217a", icone: "C#" },
  { nom: "Go", groupe: "Généralistes", couleur: "#00add8", icone: "GO" },
  { nom: "Rust", groupe: "Généralistes", couleur: "#dea584", icone: "RS" },
  { nom: "Kotlin", groupe: "Généralistes", couleur: "#7f52ff", icone: "KT" },
  { nom: "Swift", groupe: "Généralistes", couleur: "#f54c2a", icone: "SW" },
  { nom: "Dart", groupe: "Généralistes", couleur: "#0175c2", icone: "DA" },
  { nom: "Ruby", groupe: "Généralistes", couleur: "#cc342d", icone: "RB" },

  // Données et scripts
  { nom: "SQL", groupe: "Données et scripts", couleur: "#4a77a8", icone: "SQL" },
  { nom: "R", groupe: "Données et scripts", couleur: "#216c8e", icone: "R" },
  { nom: "MATLAB", groupe: "Données et scripts", couleur: "#f0e04a", icone: "MA" },
  { nom: "Bash / Shell", groupe: "Données et scripts", couleur: "#4eaa25", icone: "SH" },
  { nom: "PowerShell", groupe: "Données et scripts", couleur: "#012456", icone: "PS" },
  { nom: "Lua", groupe: "Données et scripts", couleur: "#000080", icone: "LU" },
  { nom: "Perl", groupe: "Données et scripts", couleur: "#0000a0", icone: "PE" },

  // Autres
  { nom: "Scala", groupe: "Autres", couleur: "#dc322f", icone: "SC" },
  { nom: "Haskell", groupe: "Autres", couleur: "#5e5086", icone: "HS" },
  { nom: "Elixir", groupe: "Autres", couleur: "#4b2759", icone: "EL" },
  { nom: "Julia", groupe: "Autres", couleur: "#a270ba", icone: "JU" },
  { nom: "Assembly", groupe: "Autres", couleur: "#8e43ad", icone: "AS" },
  { nom: "Objective-C", groupe: "Autres", couleur: "#0e78c3", icone: "OC" },
  { nom: "Solidity", groupe: "Autres", couleur: "#404040", icone: "SO" },

  // Catégorie fourre-tout (toujours en fin de liste)
  { nom: "Autre", groupe: "Autre", couleur: "#697386", icone: "…" },
];

export const CATEGORY_STORAGE_KEY = "todo-pro-custom-categories-v1";

/**
 * Retourne toutes les catégories, puis les catégories personnalisées sauvegardées.
 * @returns {Array<{nom: string, groupe: string, couleur: string, icone: string}>}
 */
export function getCategories() {
  return [...CATEGORIES, ...loadCustomCategories()];
}

/**
 * Charge les catégories personnalisées depuis localStorage.
 * Si le stockage est absent ou corrompu, une liste vide est retournée.
 * @returns {Array<{nom: string, groupe: string, couleur: string, icone: string}>}
 */
export function loadCustomCategories() {
  if (typeof localStorage === "undefined") {
    return [];
  }

  try {
    const rawValue = localStorage.getItem(CATEGORY_STORAGE_KEY);
    if (!rawValue) {
      return [];
    }

    const parsedValue = JSON.parse(rawValue);
    if (!Array.isArray(parsedValue)) {
      return [];
    }

    return parsedValue.filter((category) => isValidCategory(category));
  } catch (error) {
    console.warn("Impossible de lire les catégories personnalisées.", error);
    return [];
  }
}

/**
 * Vérifie qu'une catégorie possède les informations nécessaires.
 * @param {unknown} category Valeur à vérifier.
 * @returns {boolean} Vrai si la valeur peut être utilisée comme catégorie.
 */
export function isValidCategory(category) {
  if (!category || typeof category !== "object") {
    return false;
  }

  return (
    typeof category.nom === "string" &&
    category.nom.trim().length > 0 &&
    typeof category.groupe === "string" &&
    category.groupe.trim().length > 0 &&
    typeof category.couleur === "string" &&
    typeof category.icone === "string"
  );
}

/**
 * Ajoute une nouvelle catégorie personnalisée.
 * @param {{nom: string, groupe: string, couleur: string, icone?: string}} category
 * @returns {{ok: boolean, message: string, categories: Array<object>}}
 */
export function addCustomCategory(category) {
  const normalizedCategory = {
    nom: category.nom.trim(),
    groupe: category.groupe.trim(),
    couleur: category.couleur,
    icone: category.icone.trim() || category.nom.trim().slice(0, 2).toUpperCase(),
  };

  if (!isValidCategory(normalizedCategory)) {
    return {
      ok: false,
      message: "Informations de catégorie invalides.",
      categories: getCategories(),
    };
  }

  if (
    getCategories().some((item) => item.nom.toLowerCase() === normalizedCategory.nom.toLowerCase())
  ) {
    return { ok: false, message: "Cette catégorie existe déjà.", categories: getCategories() };
  }

  const customCategories = loadCustomCategories();
  const nextCategories = [...customCategories, normalizedCategory];

  try {
    localStorage.setItem(CATEGORY_STORAGE_KEY, JSON.stringify(nextCategories));
    return { ok: true, message: "Catégorie créée.", categories: getCategories() };
  } catch (error) {
    console.warn("Impossible d’enregistrer la catégorie.", error);
    return {
      ok: false,
      message: "Impossible d’enregistrer la catégorie.",
      categories: getCategories(),
    };
  }
}

/**
 * Retourne les catégories regroupées par leur propriété `groupe`.
 * @returns {Map<string, Array<{nom: string, groupe: string, couleur: string, icone: string}>>}
 */
export function getCategoryGroups() {
  const groups = new Map();

  for (const category of getCategories()) {
    if (!groups.has(category.groupe)) {
      groups.set(category.groupe, []);
    }
    groups.get(category.groupe).push(category);
  }

  return groups;
}

/**
 * Recherche une catégorie par son nom exact.
 * @param {string} categoryName Nom de la catégorie.
 * @returns {{nom: string, groupe: string, couleur: string, icone: string}|null}
 */
export function findCategory(categoryName) {
  return getCategories().find((category) => category.nom === categoryName) || null;
}
