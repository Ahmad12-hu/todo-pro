import test from "node:test";
import assert from "node:assert/strict";

import { countTasksByCategory, filterTasks } from "../js/filters.js";

const tasks = [
  {
    id: "1",
    title: "Comprendre let",
    notes: "Comparer avec const",
    category: "JavaScript",
    priority: "haute",
    completed: false,
  },
  {
    id: "2",
    title: "Créer une API",
    notes: "Node.js",
    category: "Node.js / Express",
    priority: "moyenne",
    completed: true,
  },
];

test("filterTasks combine recherche, état, catégorie et priorité", () => {
  const result = filterTasks(tasks, {
    search: "const",
    status: "a-faire",
    category: "JavaScript",
    priority: "haute",
  });

  assert.deepEqual(result, [tasks[0]]);
});

test("filterTasks retrouve une tâche terminée par son titre", () => {
  const result = filterTasks(tasks, {
    search: "API",
    status: "terminees",
    category: "toutes",
    priority: "toutes",
  });

  assert.deepEqual(result, [tasks[1]]);
});

test("countTasksByCategory compte les tâches par catégorie", () => {
  const counts = countTasksByCategory([
    ...tasks,
    { id: "3", category: "JavaScript", completed: false },
  ]);

  assert.equal(counts.get("JavaScript"), 2);
  assert.equal(counts.get("Node.js / Express"), 1);
});
