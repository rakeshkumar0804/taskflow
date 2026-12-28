import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const required = [
  "task-management/backend/package.json",
  "task-management/frontend/package.json",
  "task-management/backend/.env.example",
  "task-management/frontend/.env.example",
  "LICENSE",
];

test("required entry files exist", () => {
  for (const path of required) {
    assert.ok(existsSync(join(root, path)), `missing ${path}`);
  }
});

test("README relative links resolve", () => {
  const readme = readFileSync(join(root, "README.md"), "utf8");
  for (const match of readme.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    const target = match[1].split("#")[0].split("?")[0];
    if (!target || /^(https?:|mailto:)/.test(target)) continue;
    assert.ok(existsSync(join(root, target)), `dead README link: ${target}`);
  }
});
