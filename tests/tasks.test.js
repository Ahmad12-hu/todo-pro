import test from "node:test";
import assert from "node:assert/strict";

import {
  clearCompletedTasks,
  createTask,
  deleteTask,
  toggleTask,
  updateTask,
} from "../js/tasks.js";

test("createTask crée une tâche avec les bonnes valeurs", () => {
  const task = createTask({
    title: "Apprendre les modules",
    category: "JavaScript",
    priority: "haute",
    dueDate: "2026-12-20",
    notes: "Revoir import et export",
  });

  assert.equal(task.title, "Apprendre les modules");
  assert.equal(task.category, "JavaScript");
  assert.equal(task.priority, "haute");
  assert.equal(task.completed, false);
});

test("toggleTask inverse uniquement l'état terminé demandé", () => {
  const tasks = [
    { id: "1", title: "Première", completed: false },
    { id: "2", title: "Deuxième", completed: true },
  ];

  const toggledTasks = toggleTask(tasks, "1");

  assert.equal(toggledTasks[0].completed, true);
  assert.equal(toggledTasks[1].completed, true);
  assert.equal(tasks[0].completed, false);
});

test("deleteTask supprime uniquement la tâche demandée", () => {
  const tasks = [
    { id: "1", title: "Première", completed: false },
    { id: "2", title: "Deuxième", completed: false },
  ];

  assert.deepEqual(deleteTask(tasks, "1"), [tasks[1]]);
});

test("updateTask modifie les détails sans changer l'identifiant", () => {
  const tasks = [
    {
      id: "1",
      title: "Ancien titre",
      category: "Python",
      priority: "basse",
      dueDate: "",
      notes: "",
      completed: true,
    },
  ];

  const updatedTasks = updateTask(tasks, "1", {
    title: "Nouveau titre",
    category: "JavaScript",
    priority: "haute",
    dueDate: "2026-12-25",
    notes: "Nouvelle note",
  });

  assert.equal(updatedTasks[0].id, "1");
  assert.equal(updatedTasks[0].title, "Nouveau titre");
  assert.equal(updatedTasks[0].category, "JavaScript");
  assert.equal(updatedTasks[0].completed, true);
});

test("clearCompletedTasks conserve uniquement les tâches à faire", () => {
  const tasks = [
    { id: "1", title: "À faire", completed: false },
    { id: "2", title: "Terminée", completed: true },
  ];

  assert.deepEqual(clearCompletedTasks(tasks), [tasks[0]]);
});
