import test from "node:test";
import assert from "node:assert/strict";

import { CATEGORIES, getCategoryGroups, isValidCategory } from "../js/categories.js";

test("CATEGORIES contient JavaScript et Python", () => {
  assert.ok(CATEGORIES.some((category) => category.nom === "JavaScript"));
  assert.ok(CATEGORIES.some((category) => category.nom === "Python"));
});

test("CATEGORIES ne contient plus les anciennes catégories par défaut", () => {
  const ancienNoms = ["Personnel", "Travail", "Études", "Bien-être"];
  for (const nom of ancienNoms) {
    assert.ok(
      !CATEGORIES.some((category) => category.nom === nom),
      `${nom} ne devrait plus exister`,
    );
  }
});

test("CATEGORIES contient la catégorie Autre en fin de liste", () => {
  const derniere = CATEGORIES[CATEGORIES.length - 1];
  assert.equal(derniere.nom, "Autre");
  assert.equal(derniere.groupe, "Autre");
});

test("getCategoryGroups retourne les groupes attendus", () => {
  const groups = getCategoryGroups();

  assert.ok(groups.has("Web"));
  assert.ok(groups.has("Généralistes"));
  assert.ok(groups.has("Données et scripts"));
  assert.ok(groups.has("Autres"));
  assert.ok(groups.has("Autre"));

  assert.ok(groups.get("Web").some((category) => category.nom === "JavaScript"));
  assert.ok(groups.get("Généralistes").some((category) => category.nom === "Python"));
  assert.ok(groups.get("Données et scripts").some((category) => category.nom === "SQL"));
});

test("isValidCategory accepte une catégorie complète", () => {
  assert.equal(
    isValidCategory({
      nom: "Rust",
      groupe: "Généralistes",
      couleur: "#dea584",
      icone: "RS",
    }),
    true,
  );
});

test("isValidCategory rejette une catégorie vide", () => {
  assert.equal(isValidCategory({ nom: "", groupe: "Généralistes" }), false);
});
