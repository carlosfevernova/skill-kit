import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { lintSkill, type LintResult } from "../lib/schema.js";

export interface ValidateOptions {
  cwd?: string;
  recursive?: boolean;
}

export interface ValidateResult {
  ok: boolean;
  reports: LintResult[];
  totalErrors: number;
  totalWarnings: number;
}

/**
 * Validate one SKILL.md file, one directory containing SKILL.md, or all
 * `SKILL.md` files nested under a directory (with `recursive: true`).
 */
export function runValidate(target: string, opts: ValidateOptions = {}): ValidateResult {
  const cwd = opts.cwd ?? process.cwd();
  const absolute = resolve(cwd, target);
  const paths = collectSkillFiles(absolute, opts.recursive ?? false);
  const reports = paths.map((p) => lintSkill(readFileSync(p, "utf8"), p));
  const totalErrors = reports.reduce((sum, r) => sum + r.errorCount, 0);
  const totalWarnings = reports.reduce((sum, r) => sum + r.warningCount, 0);
  return {
    ok: totalErrors === 0 && reports.length > 0,
    reports,
    totalErrors,
    totalWarnings,
  };
}

function collectSkillFiles(target: string, recursive: boolean): string[] {
  let stat;
  try {
    stat = statSync(target);
  } catch {
    return [];
  }

  if (stat.isFile()) {
    return basename(target) === "SKILL.md" ? [target] : [];
  }

  // Directory: look for direct SKILL.md, else recurse if allowed.
  const direct = join(target, "SKILL.md");
  const results: string[] = [];
  try {
    if (statSync(direct).isFile()) results.push(direct);
  } catch {
    /* no direct SKILL.md */
  }

  if (recursive) {
    for (const entry of readdirSync(target)) {
      if (entry.startsWith(".") || entry === "node_modules") continue;
      const child = join(target, entry);
      let childStat;
      try {
        childStat = statSync(child);
      } catch {
        continue;
      }
      if (childStat.isDirectory()) results.push(...collectSkillFiles(child, true));
    }
  }
  return results;
}
