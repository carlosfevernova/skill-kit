import { describe, expect, it } from "vitest";
import { lintSkill, parseSkill } from "../src/lib/schema.js";

const goodSkill = `---
name: example-skill
description: This is a well-formed skill with a description that is long enough to be useful and short enough to scan quickly.
metadata:
  type: reference
---

# Example

## When to use

When the assistant needs to X. Specific triggers keep skill invocation deterministic.

## What to do

1. Do this
2. Then this
3. Include cross-links to [[related-skill]]

## Example

\`\`\`ts
export function example() {
  return 42;
}
\`\`\`
`;

describe("parseSkill", () => {
  it("extracts frontmatter and body from a valid document", () => {
    const p = parseSkill(goodSkill);
    expect(p.frontmatter.name).toBe("example-skill");
    expect(typeof p.frontmatter.description).toBe("string");
    expect((p.frontmatter.metadata as any)?.type).toBe("reference");
    expect(p.body).toContain("# Example");
  });

  it("handles documents without frontmatter", () => {
    const p = parseSkill("Just body content, no frontmatter.");
    expect(p.frontmatter).toEqual({});
    expect(p.body).toBe("Just body content, no frontmatter.");
  });
});

describe("lintSkill", () => {
  it("passes a well-formed skill", () => {
    const r = lintSkill(goodSkill);
    expect(r.ok).toBe(true);
    expect(r.errorCount).toBe(0);
  });

  it("errors when name is missing", () => {
    const bad = goodSkill.replace(/name: example-skill\n/, "");
    const r = lintSkill(bad);
    expect(r.ok).toBe(false);
    expect(r.issues.some((i) => i.rule === "name-required")).toBe(true);
  });

  it("errors when name is not kebab-case", () => {
    const r = lintSkill(goodSkill.replace("example-skill", "ExampleSkill"));
    expect(r.issues.some((i) => i.rule === "name-kebab")).toBe(true);
  });

  it("warns when description is too short", () => {
    const short = goodSkill.replace(
      /description:.*/,
      "description: too short",
    );
    const r = lintSkill(short);
    expect(r.issues.some((i) => i.rule === "description-too-short")).toBe(true);
  });

  it("errors when body is too thin", () => {
    const thin = `---
name: skinny
description: This description is long enough to be considered valid for our schema even though the body is empty.
metadata:
  type: reference
---

Only a handful of words here.`;
    const r = lintSkill(thin);
    expect(r.issues.some((i) => i.rule === "body-too-thin")).toBe(true);
  });

  it("computes word count", () => {
    const r = lintSkill(goodSkill);
    expect(r.wordCount).toBeGreaterThan(20);
  });
});
