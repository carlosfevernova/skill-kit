export { parseSkill, lintSkill } from "./lib/schema.js";
export type { ParsedSkill, SkillFrontmatter, LintResult, LintIssue, LintSeverity } from "./lib/schema.js";

export { renderSkillTemplate } from "./lib/template.js";
export type { SkillTemplateOptions } from "./lib/template.js";

export { runInit } from "./commands/init.js";
export type { InitOptions, InitResult } from "./commands/init.js";

export { runValidate } from "./commands/validate.js";
export type { ValidateOptions, ValidateResult } from "./commands/validate.js";

export { runPublishCheck } from "./commands/publish.js";
export type { PublishOptions, PublishCheckResult } from "./commands/publish.js";

export const VERSION = "0.1.0";
