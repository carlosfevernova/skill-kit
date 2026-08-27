# skill-kit

**The Vite for Claude Skills.** Scaffold, validate, and package Claude skills with progressive-disclosure auditing and SKILL.md schema checks.

```bash
npm i -g @carlosfevernova/skill-kit
skill init my-skill
skill validate my-skill
```

*(The unscoped `skill-kit` name was too similar to an existing package; this one lives in the `@carlosfevernova` scope.)*

## Why this exists

Anthropic's [Claude Skills marketplace](https://console.anthropic.com/skills) launched in mid-2026, and the ecosystem exploded — [Superpowers](https://github.com/anthropics/superpowers) hit 94K stars, Karpathy's `CLAUDE.md` post is at [109K stars](https://miraflow.ai/blog/karpathy-claude-md-100k-github-stars-ai-coding-2026), and there are now 4,000+ skills in the wild. But the tooling around building them is anemic:

- `claude-skills-cli` exists but only does one thing (list installed skills).
- There's no linter for the `SKILL.md` frontmatter schema.
- There's no scaffold that gets you to a passing template on the first try.
- Nobody checks progressive-disclosure hygiene (long skills with no headings, no cross-links, no examples).

`skill-kit` is that missing tool. It's what you'd want if you thought about skills the way you think about npm packages.

## Commands

### `skill init <name>`

Scaffold a new skill at `./<name>/SKILL.md`.

```
skill init token-optimizer
✔ Created /path/to/token-optimizer/SKILL.md
  Next: edit that file, then run 'skill validate token-optimizer'
```

Options:
- `-d, --description <text>` — the frontmatter description
- `-t, --type <type>` — one of `reference | feedback | project | user` (default `reference`)
- `-f, --force` — overwrite an existing file

### `skill validate [target]`

Lint a single `SKILL.md`, a skill directory, or (with `-r`) a tree of them.

```
skill validate .
✔ /path/to/token-optimizer/SKILL.md  (147 words)
    info    no-cross-links           Big skill with no [[wiki-style]] cross-links

1 skill(s) · 0 error(s) · 1 warning(s)
```

**Rules enforced (v0.1):**

| Severity | Rule | What it checks |
|---|---|---|
| error | `name-required` | Frontmatter has non-empty `name` |
| error | `name-kebab` | `name` is lowercase kebab-case |
| error | `description-required` | Frontmatter has a `description` |
| warning | `description-too-short` | `description` is < 40 chars |
| warning | `description-too-long` | `description` is > 500 chars |
| warning | `metadata-missing` | Frontmatter has a `metadata.type` |
| error | `body-too-thin` | Body has < 30 words |
| warning | `body-too-heavy` | Body has > 4000 words — split into sub-files |
| warning | `no-headings` | Long body without any `#` headings |
| info | `no-code-blocks` | Long body without any code examples |
| info | `no-cross-links` | Long body without any `[[wiki-style]]` links |

Rules are opinionated and pragmatic. If you disagree with any, file an issue — the roadmap includes an `.skillrc.json` for per-project rule overrides.

### `skill publish [target]`

Runs `validate`, and if it passes, prints the Anthropic marketplace URL where you'd upload the skill. **Actual API publishing lands in v0.2** once the Anthropic marketplace API stabilizes.

```
skill publish token-optimizer
✔ /path/to/token-optimizer/SKILL.md  (312 words)

✔ Skill is ready to publish

  Publish here: https://console.anthropic.com/skills/new?name=token-optimizer
```

## Programmatic API

Everything the CLI does is also available as a plain module:

```ts
import { runInit, runValidate, lintSkill, renderSkillTemplate } from "skill-kit";

const source = renderSkillTemplate({ name: "hello", description: "..." });
const result = lintSkill(source);
console.log(result.ok, result.issues);
```

Useful when you want to embed skill validation in your own CI, a website, or a VS Code extension.

## Related

- [`vercel-armor`](https://www.npmjs.com/package/vercel-armor) — resilience toolkit for Vercel APIs
- [`mcp-armor`](https://www.npmjs.com/package/mcp-armor) — MCP proxy with token compression + security scan

Same author, same DNA — different corner of the Claude ecosystem.

## Roadmap

- **v0.2** — real publish to Anthropic marketplace API; `--json` output for CI; VS Code extension
- **v0.3** — `.skillrc.json` for custom rule sets; `skill lint --fix` autofixer; workspace mode

## License

MIT — Carlos F. Vernova
