export interface SkillFrontmatter {
  name?: string;
  description?: string;
  metadata?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface ParsedSkill {
  frontmatter: SkillFrontmatter;
  body: string;
  raw: string;
}

export type LintSeverity = "error" | "warning" | "info";

export interface LintIssue {
  severity: LintSeverity;
  rule: string;
  message: string;
  line?: number;
}

export interface LintResult {
  path?: string;
  ok: boolean;
  issues: LintIssue[];
  errorCount: number;
  warningCount: number;
  frontmatter: SkillFrontmatter | null;
  wordCount: number;
}

const FRONTMATTER_PATTERN = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

/**
 * Extract YAML frontmatter and body from a SKILL.md string.
 * The frontmatter is parsed with a minimal YAML subset — we only need
 * scalar fields (name, description, metadata.type) and nested one-level maps.
 */
export function parseSkill(source: string): ParsedSkill {
  const match = source.match(FRONTMATTER_PATTERN);
  if (!match) return { frontmatter: {}, body: source.trim(), raw: source };
  const [, yamlText, body] = match;
  return {
    frontmatter: parseYamlMinimal(yamlText ?? ""),
    body: (body ?? "").trim(),
    raw: source,
  };
}

/**
 * Minimal YAML parser — supports the subset used by Claude Skill frontmatter:
 *   - `key: value` scalars (strings, no quotes needed)
 *   - `key:` block introducing an indented map
 *   - Simple quoted strings ("...", '...')
 * Not a general YAML parser. Keep the frontmatter simple.
 */
function parseYamlMinimal(text: string): SkillFrontmatter {
  const out: Record<string, unknown> = {};
  let currentBlock: string | null = null;
  const blockAccumulator: Record<string, Record<string, unknown>> = {};

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/\r$/, "");
    if (line.trim().length === 0 || line.trim().startsWith("#")) continue;

    // Nested (indented) key inside a block
    if (currentBlock && /^\s{2}\S/.test(line)) {
      const idx = line.indexOf(":");
      if (idx > 0) {
        const key = line.slice(0, idx).trim();
        const rawValue = line.slice(idx + 1).trim();
        const block = blockAccumulator[currentBlock] ?? (blockAccumulator[currentBlock] = {});
        block[key] = unquote(rawValue);
      }
      continue;
    }

    // Top-level `key:` (starts a block) or `key: value` scalar
    const idx = line.indexOf(":");
    if (idx <= 0) continue;
    const key = line.slice(0, idx).trim();
    const value = line.slice(idx + 1).trim();
    if (value === "") {
      currentBlock = key;
      blockAccumulator[key] = {};
      out[key] = blockAccumulator[key];
    } else {
      currentBlock = null;
      out[key] = unquote(value);
    }
  }
  return out;
}

function unquote(v: string): string {
  const trimmed = v.trim();
  if (trimmed.length === 0) return "";
  const first = trimmed[0];
  const last = trimmed[trimmed.length - 1];
  if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

/**
 * Lint a Claude SKILL.md file. Rules are opinionated but pragmatic — they
 * reflect the guidance from Anthropic docs plus the empirical patterns from
 * the Superpowers / Awesome Claude Skills repos.
 */
export function lintSkill(source: string, path?: string): LintResult {
  const parsed = parseSkill(source);
  const issues: LintIssue[] = [];
  const fm = parsed.frontmatter;

  // Required fields ------------------------------------------------------
  if (!fm.name || typeof fm.name !== "string" || fm.name.trim().length === 0) {
    issues.push({ severity: "error", rule: "name-required", message: "Frontmatter must include a non-empty `name`" });
  } else if (!/^[a-z0-9-]+$/.test(fm.name)) {
    issues.push({
      severity: "error",
      rule: "name-kebab",
      message: `\`name\` must be lowercase kebab-case (got "${fm.name}")`,
    });
  }

  if (!fm.description || typeof fm.description !== "string") {
    issues.push({ severity: "error", rule: "description-required", message: "Frontmatter must include a `description`" });
  } else {
    const len = fm.description.length;
    if (len < 40) issues.push({ severity: "warning", rule: "description-too-short", message: `\`description\` is ${len} chars — aim for 80–200 so future you knows when this skill is relevant` });
    if (len > 500) issues.push({ severity: "warning", rule: "description-too-long", message: `\`description\` is ${len} chars — keep it under 500 for scannability` });
  }

  const metadata = fm.metadata as Record<string, unknown> | undefined;
  if (!metadata || typeof metadata !== "object") {
    issues.push({ severity: "warning", rule: "metadata-missing", message: "Consider adding a `metadata.type` field for cataloguing" });
  }

  // Body checks ----------------------------------------------------------
  const words = parsed.body.split(/\s+/).filter((w) => w.length > 0);
  const wordCount = words.length;

  if (wordCount < 30) {
    issues.push({ severity: "error", rule: "body-too-thin", message: `Body has ${wordCount} words — a useful skill needs more context` });
  } else if (wordCount > 4000) {
    issues.push({
      severity: "warning",
      rule: "body-too-heavy",
      message: `Body has ${wordCount} words — consider progressive disclosure (link out to sub-files instead of inlining)`,
    });
  }

  // Progressive disclosure heuristics -----------------------------------
  const hasHeadings = /^#{1,3} /m.test(parsed.body);
  if (!hasHeadings && wordCount > 200) {
    issues.push({ severity: "warning", rule: "no-headings", message: "Long body without headings — hard to scan" });
  }

  const codeBlockCount = (parsed.body.match(/```/g) ?? []).length / 2;
  if (wordCount > 500 && codeBlockCount === 0) {
    issues.push({ severity: "info", rule: "no-code-blocks", message: "Long body with no examples — most useful skills include at least one code block" });
  }

  const linkCount = (parsed.body.match(/\[\[[^\]]+\]\]/g) ?? []).length;
  if (wordCount > 800 && linkCount === 0) {
    issues.push({
      severity: "info",
      rule: "no-cross-links",
      message: "Big skill with no [[wiki-style]] cross-links — related skills stay disconnected",
    });
  }

  const errorCount = issues.filter((i) => i.severity === "error").length;
  const warningCount = issues.filter((i) => i.severity === "warning").length;

  return {
    path,
    ok: errorCount === 0,
    issues,
    errorCount,
    warningCount,
    frontmatter: fm,
    wordCount,
  };
}
