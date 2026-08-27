import { Command } from "commander";
import kleur from "kleur";
import { runInit } from "./commands/init.js";
import { runPublishCheck } from "./commands/publish.js";
import { runValidate } from "./commands/validate.js";
import type { LintResult } from "./lib/schema.js";

const program = new Command();

program
  .name("skill")
  .description("Scaffold, validate, and publish Claude Skills.")
  .version("0.1.0");

program
  .command("init <name>")
  .description("Scaffold a new SKILL.md at ./<name>/SKILL.md")
  .option("-d, --description <text>", "Skill description")
  .option("-t, --type <type>", "Skill type (reference|feedback|project|user)", "reference")
  .option("-f, --force", "Overwrite if the file exists")
  .action((name: string, opts) => {
    const r = runInit(name, opts);
    if (r.ok) {
      console.log(kleur.green(`✔ ${r.message}`));
      console.log(kleur.dim(`  Next: edit ${r.skillFile}, then run 'skill validate ${name}'`));
    } else {
      console.error(kleur.red(`✖ ${r.message}`));
      process.exit(1);
    }
  });

program
  .command("validate [target]")
  .description("Validate a SKILL.md or a directory of skills")
  .option("-r, --recursive", "Recurse into subdirectories")
  .action((target: string | undefined, opts) => {
    const r = runValidate(target ?? ".", opts);
    if (r.reports.length === 0) {
      console.error(kleur.yellow(`No SKILL.md found at "${target ?? "."}"`));
      process.exit(1);
    }
    for (const rep of r.reports) printLintReport(rep);
    const status = r.totalErrors === 0 ? kleur.green : kleur.red;
    console.log(
      status(
        `\n${r.reports.length} skill(s) · ${r.totalErrors} error(s) · ${r.totalWarnings} warning(s)`,
      ),
    );
    if (r.totalErrors > 0) process.exit(1);
  });

program
  .command("publish [target]")
  .description("Readiness check + Anthropic marketplace URL")
  .option("-f, --force", "Skip lint gate")
  .action((target: string | undefined, opts) => {
    const r = runPublishCheck(target ?? ".", opts);
    if (!r.lint) {
      console.error(kleur.red(`✖ ${r.message}`));
      process.exit(1);
    }
    printLintReport(r.lint);
    if (r.ok) {
      console.log(kleur.green(`\n✔ ${r.message}`));
      if (r.suggestedMarketplaceUrl) {
        console.log(kleur.cyan(`\n  Publish here: ${r.suggestedMarketplaceUrl}`));
      }
    } else {
      console.error(kleur.red(`\n✖ ${r.message}`));
      process.exit(1);
    }
  });

function printLintReport(rep: LintResult): void {
  const header = rep.path ?? "<inline>";
  const stateIcon = rep.ok ? kleur.green("✔") : kleur.red("✖");
  console.log(`${stateIcon} ${kleur.bold(header)}  ${kleur.dim(`(${rep.wordCount} words)`)}`);
  for (const issue of rep.issues) {
    const color =
      issue.severity === "error" ? kleur.red : issue.severity === "warning" ? kleur.yellow : kleur.dim;
    console.log(`    ${color(issue.severity.padEnd(7))} ${kleur.dim(issue.rule.padEnd(24))} ${issue.message}`);
  }
}

program.parse();
