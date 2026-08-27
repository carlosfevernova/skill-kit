import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { renderSkillTemplate } from "../lib/template.js";

export interface InitOptions {
  cwd?: string;
  description?: string;
  type?: string;
  force?: boolean;
}

export interface InitResult {
  ok: boolean;
  skillDir: string;
  skillFile: string;
  message: string;
}

/**
 * Scaffold a new Claude skill directory at `<cwd>/<name>/SKILL.md`.
 * Refuses to overwrite unless `force: true`.
 */
export function runInit(name: string, opts: InitOptions = {}): InitResult {
  if (!/^[a-z0-9-]+$/.test(name)) {
    return {
      ok: false,
      skillDir: "",
      skillFile: "",
      message: `Skill name must be lowercase kebab-case, got "${name}"`,
    };
  }

  const cwd = opts.cwd ?? process.cwd();
  const skillDir = resolve(cwd, name);
  const skillFile = join(skillDir, "SKILL.md");

  if (existsSync(skillFile) && !opts.force) {
    return {
      ok: false,
      skillDir,
      skillFile,
      message: `${skillFile} already exists — pass --force to overwrite`,
    };
  }

  mkdirSync(skillDir, { recursive: true });
  writeFileSync(
    skillFile,
    renderSkillTemplate({ name, description: opts.description, type: opts.type }),
    "utf8",
  );

  return {
    ok: true,
    skillDir,
    skillFile,
    message: `Created ${skillFile}`,
  };
}
