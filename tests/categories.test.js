import test from "node:test";
import assert from "node:assert/strict";

import { CATEGORIES, getCategoryGroups, isValidCategory } from "../js/categories.js";

test("CATEGORIES contient JavaScript et Python", () => {
  assert.ok(CATEGORIES.some((category) => category.nom === "JavaScript"));
  assert.ok(CATEGORIES.some((category) => category.nom === "Python"));
});

test("getCategoryGroups retourne les catégories dans leurs groupes", () => {
  const groups = getCategoryGroups();

  assert.ok(groups.has("Langages"));
  assert.ok(groups.get("Langages").some((category) => category.nom === "JavaScript"));
});

test("isValidCategory accepte une catégorie complète", () => {
  assert.equal(
    isValidCategory({
      nom: "Rust",
      groupe: "Langages",
      couleur: "#dea584",
      icone: "RS",
    }),
    true,
  );
});

test("isValidCategory rejette une catégorie vide", () => {
  assert.equal(isValidCategory({ nom: "", groupe: "Langages" }), false);
});
