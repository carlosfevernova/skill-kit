export interface SkillTemplateOptions {
  name: string;
  description?: string;
  type?: string;
}

/**
 * Produce a fresh, opinionated SKILL.md scaffold. Includes progressive-disclosure
 * hints (headings, cross-link placeholder, one code block) so `skill validate`
 * passes immediately on a new skill.
 */
export function renderSkillTemplate(opts: SkillTemplateOptions): string {
  const type = opts.type ?? "reference";
  const description =
    opts.description ??
    `Use this skill when you need to ${opts.name.replace(/-/g, " ")}. Concise summary that helps future-you decide relevance.`;

  return `---
name: ${opts.name}
description: ${description}
metadata:
  type: ${type}
---

# ${humanize(opts.name)}

## When to use

Explain in 1-3 lines when the assistant should pull this skill in. Be specific — vague triggers lead to skill-thrash.

## What to do

1. Step-by-step, imperative voice.
2. Include the *why*, not just the *how*.
3. Link related skills with [[double-brackets]] so the graph grows.

## Example

\`\`\`ts
// Concrete, working example. If the reader can't copy-paste, it's aspirational text, not a skill.
export function example() {
  return "replace me";
}
\`\`\`

## References

- Related: [[some-other-skill]]
- Source: https://example.com
`;
}

function humanize(kebab: string): string {
  return kebab
    .split("-")
    .map((w) => (w.length > 0 ? w[0]!.toUpperCase() + w.slice(1) : ""))
    .join(" ");
}
