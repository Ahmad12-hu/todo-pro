/**
 * Tableau unique contenant toutes les catégories disponibles.
 * Pour ajouter une catégorie : ajoute simplement un objet dans cette liste.
 */
export const CATEGORIES = [
  { nom: "JavaScript", groupe: "Langages", couleur: "#e7b91a", icone: "JS" },
  { nom: "TypeScript", groupe: "Langages", couleur: "#3178c6", icone: "TS" },
  { nom: "Python", groupe: "Langages", couleur: "#3776ab", icone: "PY" },
  { nom: "C", groupe: "Langages", couleur: "#6a86a9", icone: "C" },
  { nom: "C++", groupe: "Langages", couleur: "#3d7bb4", icone: "C++" },
  { nom: "Java", groupe: "Langages", couleur: "#e76f00", icone: "JV" },
  { nom: "SQL", groupe: "Langages", couleur: "#4a77a8", icone: "SQL" },
  { nom: "Bash", groupe: "Langages", couleur: "#4eaa25", icone: "SH" },
  { nom: "React", groupe: "Frameworks et bibliothèques", couleur: "#087ea4", icone: "RE" },
  {
    nom: "Node.js / Express",
    groupe: "Frameworks et bibliothèques",
    couleur: "#4a9c3c",
    icone: "N",
  },
  { nom: "Django", groupe: "Frameworks et bibliothèques", couleur: "#28785b", icone: "DJ" },
  { nom: "Flask", groupe: "Frameworks et bibliothèques", couleur: "#555555", icone: "FL" },
  { nom: "FastAPI", groupe: "Frameworks et bibliothèques", couleur: "#0798a3", icone: "FA" },
  { nom: "Tailwind CSS", groupe: "Frameworks et bibliothèques", couleur: "#087ea4", icone: "TW" },
  { nom: "HTML/CSS", groupe: "Web", couleur: "#e34c26", icone: "HC" },
  { nom: "API REST", groupe: "Web", couleur: "#7652c7", icone: "API" },
  { nom: "Git/GitHub", groupe: "Outils et DevOps", couleur: "#dc6c35", icone: "GH" },
  { nom: "Docker", groupe: "Outils et DevOps", couleur: "#2680c8", icone: "DK" },
  { nom: "Linux", groupe: "Outils et DevOps", couleur: "#7b6a27", icone: "LX" },
  { nom: "Terraform", groupe: "Outils et DevOps", couleur: "#7251a6", icone: "TF" },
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
