import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { runInit } from "../src/commands/init.js";
import { runValidate } from "../src/commands/validate.js";
import { runPublishCheck } from "../src/commands/publish.js";

describe("runInit", () => {
  let dir: string;
  beforeEach(() => { dir = mkdtempSync(join(tmpdir(), "skill-kit-init-")); });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("creates SKILL.md at ./<name>/SKILL.md", () => {
    const r = runInit("hello-world", { cwd: dir });
    expect(r.ok).toBe(true);
    const content = readFileSync(r.skillFile, "utf8");
    expect(content).toContain("name: hello-world");
    expect(content).toContain("# Hello World");
  });

  it("refuses invalid names", () => {
    const r = runInit("Bad Name", { cwd: dir });
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/kebab-case/);
  });

  it("refuses to overwrite without --force", () => {
    runInit("foo", { cwd: dir });
    const r = runInit("foo", { cwd: dir });
    expect(r.ok).toBe(false);
  });

  it("overwrites with --force", () => {
    runInit("foo", { cwd: dir });
    const r = runInit("foo", { cwd: dir, force: true });
    expect(r.ok).toBe(true);
  });
});

describe("runValidate", () => {
  let dir: string;
  beforeEach(() => { dir = mkdtempSync(join(tmpdir(), "skill-kit-val-")); });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("validates a scaffolded skill successfully", () => {
    runInit("scaffolded", { cwd: dir });
    const r = runValidate("scaffolded", { cwd: dir });
    expect(r.ok).toBe(true);
    expect(r.reports.length).toBe(1);
  });

  it("recursive mode finds multiple skills", () => {
    runInit("a", { cwd: dir });
    runInit("b", { cwd: dir });
    const r = runValidate(".", { cwd: dir, recursive: true });
    expect(r.reports.length).toBe(2);
  });

  it("returns empty when no SKILL.md is found", () => {
    const r = runValidate("nonexistent", { cwd: dir });
    expect(r.reports.length).toBe(0);
  });
});

describe("runPublishCheck", () => {
  let dir: string;
  beforeEach(() => { dir = mkdtempSync(join(tmpdir(), "skill-kit-pub-")); });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("passes and suggests marketplace URL for valid skill", () => {
    runInit("good", { cwd: dir });
    const r = runPublishCheck("good", { cwd: dir });
    expect(r.ok).toBe(true);
    expect(r.suggestedMarketplaceUrl).toMatch(/console\.anthropic\.com/);
  });

  it("fails when skill has lint errors, unless --force", () => {
    mkdirSync(join(dir, "broken"), { recursive: true });
    writeFileSync(
      join(dir, "broken", "SKILL.md"),
      "---\nname: BadName\n---\n\nempty",
      "utf8",
    );
    const r = runPublishCheck("broken", { cwd: dir });
    expect(r.ok).toBe(false);
    const forced = runPublishCheck("broken", { cwd: dir, force: true });
    expect(forced.ok).toBe(true);
  });
});
