/**
 * Unit tests for the pure Flow Health calculator (utils/flowHealth.js).
 * Run: npm test
 */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { calculateFlowHealth, getLabelForScore } = require("./utils/flowHealth");

const NOW = new Date("2026-01-15T12:00:00Z");
const PAST = "2026-01-10T12:00:00Z";
const FUTURE = "2026-01-20T12:00:00Z";
const task = (extra = {}) => ({
  status: "To Do",
  priority: "medium",
  dueDate: FUTURE,
  assignedTo: "user-1",
  updatedAt: NOW.toISOString(),
  ...extra,
});

test("fewer than 3 active tasks is insufficient data, Done tasks do not count", () => {
  const r = calculateFlowHealth({
    tasks: [task(), task(), task({ status: "Done" })],
    now: NOW,
  });
  assert.equal(r.availability, "insufficient_data");
  assert.equal(r.score, null);
  assert.equal(r.label, "NOT ENOUGH DATA");
  assert.equal(r.metrics.activeTasks, 2);
});

test("healthy board scores 100 OPTIMAL with no penalties", () => {
  const r = calculateFlowHealth({ tasks: [task(), task(), task()], now: NOW });
  assert.equal(r.score, 100);
  assert.equal(r.label, "OPTIMAL");
  assert.deepEqual(r.penalties, []);
  assert.equal(r.totalDeduction, 0);
});

test("label boundaries", () => {
  assert.equal(getLabelForScore(90), "OPTIMAL");
  assert.equal(getLabelForScore(89), "STABLE");
  assert.equal(getLabelForScore(75), "STABLE");
  assert.equal(getLabelForScore(74), "AT RISK");
  assert.equal(getLabelForScore(50), "AT RISK");
  assert.equal(getLabelForScore(49), "CRITICAL");
  assert.equal(getLabelForScore(null), "NOT ENOUGH DATA");
});

test("overdue high/critical deduction is capped at 30", () => {
  const tasks = Array.from({ length: 5 }, () =>
    task({ priority: "high", dueDate: PAST })
  );
  const r = calculateFlowHealth({ tasks, now: NOW });
  assert.equal(r.metrics.overdueHighCritical, 5);
  assert.equal(r.penalties[0].points, 30);
  assert.equal(r.score, 70);
  assert.equal(r.label, "AT RISK");
});

test("blocked, stale (capped) and personal WIP congestion stack", () => {
  const tasks = Array.from({ length: 6 }, (_, i) =>
    task({ status: "In Progress", updatedAt: PAST, isBlocked: i === 0 })
  );
  const r = calculateFlowHealth({ tasks, now: NOW, scope: "personal" });
  // stale 6*4 capped to 20, blocked 6, WIP congestion 8
  assert.equal(r.totalDeduction, 34);
  assert.equal(r.score, 66);
  assert.equal(r.metrics.activeMembers, 1);
});

test("completed tasks never attract penalties", () => {
  const done = task({
    status: "Done",
    priority: "critical",
    dueDate: PAST,
    isBlocked: true,
    assignedTo: null,
  });
  const r = calculateFlowHealth({
    tasks: [task(), task(), task(), done, done],
    now: NOW,
  });
  assert.equal(r.score, 100);
});

test("invalid scope and member count fall back safely", () => {
  const tasks = [
    task({ status: "In Progress" }),
    task({ status: "In Progress" }),
    task(),
  ];
  const r = calculateFlowHealth({
    tasks,
    now: NOW,
    scope: "bogus",
    activeMemberCount: NaN,
  });
  assert.equal(r.scope, "workspace");
  assert.equal(r.metrics.activeMembers, 1);
  // 2 in progress > 1.5 * 1 member -> WIP congestion 8
  assert.equal(r.score, 92);
});
