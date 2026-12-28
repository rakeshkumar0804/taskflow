/**
 * Unit tests for the pure dependency-graph engine (utils/dependencyGraph.js).
 * Run: npm test   (node --test test-dependency-graph.js)
 */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  normalizeId,
  hasCycle,
  topologicalSort,
  deriveDependencyState,
} = require("./utils/dependencyGraph");

const task = (id, dependsOn = [], extra = {}) => ({ _id: id, dependsOn, ...extra });

test("normalizeId handles strings, ObjectId-like values and nested _id", () => {
  assert.equal(normalizeId("  abc  "), "abc");
  assert.equal(normalizeId({ toHexString: () => "deadbeef" }), "deadbeef");
  assert.equal(normalizeId({ _id: "nested" }), "nested");
  assert.equal(normalizeId(null), "");
  assert.equal(normalizeId(undefined), "");
});

test("hasCycle rejects self-dependency and direct cycles", () => {
  const tasks = [task("a"), task("b", ["a"])];
  assert.equal(hasCycle(tasks, "a", "a"), true);
  assert.equal(hasCycle(tasks, "a", "b"), true); // a would depend on b, b already depends on a
  assert.equal(hasCycle(tasks, "b", "a"), false); // already the existing direction
});

test("hasCycle detects transitive cycles", () => {
  const tasks = [task("a"), task("b", ["a"]), task("c", ["b"])];
  assert.equal(hasCycle(tasks, "a", "c"), true);
  assert.equal(hasCycle(tasks, "c", "a"), false);
});

test("topologicalSort orders prerequisites before dependents", () => {
  const tasks = [task("c", ["b"]), task("b", ["a"]), task("a"), task("z")];
  const sorted = topologicalSort(tasks);
  assert.equal(sorted.length, 4);
  assert.ok(sorted.indexOf("a") < sorted.indexOf("b"));
  assert.ok(sorted.indexOf("b") < sorted.indexOf("c"));
});

test("deriveDependencyState covers completed/blocked/waiting/ready", () => {
  const done = { status: "Done" };
  const open = { status: "In Progress" };
  assert.equal(deriveDependencyState({ status: "Done" }, [open]), "completed");
  assert.equal(deriveDependencyState({ isBlocked: true }, [open]), "blocked_and_waiting");
  assert.equal(deriveDependencyState({ isBlocked: true }, [done]), "blocked");
  assert.equal(deriveDependencyState({}, [open]), "waiting");
  assert.equal(deriveDependencyState({}, [done]), "ready");
  assert.equal(deriveDependencyState({}, []), "ready");
});
