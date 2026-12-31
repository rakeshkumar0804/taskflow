/**
 * Unit tests for the pure Release Readiness engine (utils/releaseReadiness.js).
 * Run: npm test
 */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { calculateReleaseReadiness } = require("./utils/releaseReadiness");

const DAY = 24 * 60 * 60 * 1000;
const past = () => new Date(Date.now() - DAY).toISOString();
const future = () => new Date(Date.now() + DAY).toISOString();
const task = (extra = {}) => ({
  status: "To Do",
  priority: "medium",
  dueDate: future(),
  assignedTo: "user-1",
  ...extra,
});

test("cancelled release closes scoring with null score", () => {
  const r = calculateReleaseReadiness({ status: "cancelled" }, [], [task()]);
  assert.equal(r.availability, "cancelled");
  assert.equal(r.score, null);
  assert.equal(r.label, "CANCELLED");
  assert.equal(r.metrics.totalTasks, 0);
});

test("shipped release reports counts but no active score", () => {
  const r = calculateReleaseReadiness(
    { status: "shipped" },
    [{ _id: "m1", status: "completed" }, { _id: "m2", status: "active" }],
    [task({ status: "Done" }), task()]
  );
  assert.equal(r.availability, "shipped");
  assert.equal(r.score, null);
  assert.equal(r.metrics.totalTasks, 2);
  assert.equal(r.metrics.completedTasks, 1);
  assert.equal(r.metrics.completedMilestones, 1);
  assert.equal(r.metrics.totalMilestones, 2);
});

test("zero active tasks is insufficient data, not zero percent", () => {
  const r = calculateReleaseReadiness({ status: "active" }, [], []);
  assert.equal(r.availability, "insufficient_data");
  assert.equal(r.score, null);
});

test("tasks under only cancelled milestones are excluded", () => {
  const r = calculateReleaseReadiness(
    { status: "active" },
    [{ _id: "m1", status: "cancelled" }],
    [task(), task({ milestone: "m1" })]
  );
  assert.equal(r.availability, "insufficient_data");
  assert.equal(r.metrics.totalMilestones, 0);
});

test("base score blends task and milestone ratios, friction deducts", () => {
  const milestones = [
    { _id: "m1", status: "completed", dueDate: future() },
    { _id: "m2", status: "active", dueDate: future() },
  ];
  const tasks = [
    task({ status: "Done", milestone: "m1" }),
    task({ status: "Done", milestone: "m2" }),
    task({ milestone: "m2", isBlocked: true, priority: "high", assignedTo: null }),
    task({ milestone: "m2" }),
  ];
  const r = calculateReleaseReadiness({ status: "active" }, milestones, tasks);
  // base = (2/4 * 0.7 + 1/2 * 0.3) * 100 = 50; blocked 15 + unassigned high 8
  assert.equal(r.score, 27);
  assert.equal(r.label, "CRITICAL");
  assert.equal(r.metrics.blockedTasks, 1);
  assert.equal(r.metrics.unassignedHighCriticalTasks, 1);
});

test("overdue deduction is capped and score floors at zero", () => {
  const tasks = Array.from({ length: 4 }, () =>
    task({ priority: "low", dueDate: past() })
  );
  const r = calculateReleaseReadiness({ status: "active" }, [], tasks);
  const driver = r.drivers.find((d) => d.type === "overdue_task");
  assert.equal(driver.deduction, 25);
  assert.equal(r.score, 0);
});

test("fully completed release scores 100 OPTIMAL", () => {
  const tasks = [task({ status: "Done" }), task({ status: "Done" })];
  const r = calculateReleaseReadiness({ status: "active" }, [], tasks);
  assert.equal(r.score, 100);
  assert.equal(r.label, "OPTIMAL");
  assert.deepEqual(r.drivers, []);
});
