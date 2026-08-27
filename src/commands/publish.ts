import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { lintSkill, type LintResult } from "../lib/schema.js";

export interface PublishOptions {
  cwd?: string;
  force?: boolean;
}

export interface PublishCheckResult {
  ok: boolean;
  skillFile: string;
  lint: LintResult | null;
  suggestedMarketplaceUrl: string | null;
  message: string;
}

/**
 * `publish` in v0.1 is a **readiness check** — it lints, computes a
 * marketplace-ready name, and prints the Anthropic marketplace URL where the
 * user can drop the skill. Actual API publishing lands in v0.2 once the
 * Anthropic marketplace API stabilizes.
 */
export function runPublishCheck(target: string, opts: PublishOptions = {}): PublishCheckResult {
  const cwd = opts.cwd ?? process.cwd();
  const skillFile = resolve(cwd, target.endsWith(".md") ? target : join(target, "SKILL.md"));

  let source: string;
  try {
    source = readFileSync(skillFile, "utf8");
  } catch (e) {
    return {
      ok: false,
      skillFile,
      lint: null,
      suggestedMarketplaceUrl: null,
      message: `Could not read ${skillFile}: ${(e as Error).message}`,
    };
  }

  const lint = lintSkill(source, skillFile);
  const passing = lint.ok || opts.force === true;

  const name = (lint.frontmatter?.name as string | undefined) ?? "";
  const suggestedMarketplaceUrl = name
    ? `https://console.anthropic.com/skills/new?name=${encodeURIComponent(name)}`
    : null;

  return {
    ok: passing,
    skillFile,
    lint,
    suggestedMarketplaceUrl,
    message: passing
      ? "Skill is ready to publish"
      : `Skill has ${lint.errorCount} error(s). Fix them or re-run with --force`,
  };
}
