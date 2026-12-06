// Leanness gate for rules/RULES.md — it loads in every session of every repo, so
// it must stay lean: one line per rule, a link to the note that holds the detail, and
// a hard size cap. The cap is in bytes because what loads is paid for by size: a file
// can pass a line count and still be 35 KB (it once was).
// Also checks rules/scoped/*.md, the rules that load only for matching files: each must
// carry `paths:` frontmatter, or Claude Code would load it at every launch after all.
// Run: node scripts/check-rules-lean.mjs   (exit 1 on violation)
import { readFileSync, readdirSync, existsSync } from "node:fs";

const MAX_BYTES = 12288;     // RULES.md as a whole: 12 KiB (~3k tokens). To add a rule, trim another.
const MAX_RULE_CHARS = 450;  // one always-on rule, link included (the byte cap above is the real limit)
const MAX_SCOPED_RULE_CHARS = 1100; // a scoped rule loads rarely, so it may keep more of its wording
const MAX_RULES = 60;        // a soft ceiling — past this, prune or move detail to knowledge/

const violations = [];

function ruleBlocks(file) {
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  const out = [];
  lines.forEach((l, i) => {
    if (!/^- \*\*/.test(l)) return;
    let end = lines.length;
    for (let j = i + 1; j < lines.length; j++) {
      if (/^- |^## |^> |^#/.test(lines[j]) || lines[j].trim() === "") { end = j; break; }
    }
    out.push({
      title: l.match(/^- \*\*(.+?)\*\*/)[1].replace(/\.$/, ""),
      text: lines.slice(i, end).join(" ").replace(/\s+/g, " ").trim(),
    });
  });
  return { lines, rules: out };
}

const main = ruleBlocks("rules/RULES.md");
// Counted with LF line endings, so a Windows checkout (CRLF) gives the same answer as any other.
const bytes = Buffer.byteLength(readFileSync("rules/RULES.md", "utf8").replace(/\r\n/g, "\n"), "utf8");
if (bytes > MAX_BYTES) {
  violations.push(`RULES.md is ${bytes} bytes > ${MAX_BYTES}: shorten rules (detail goes in the linked note) or move file-specific ones to rules/scoped/`);
}
for (const r of main.rules) {
  if (r.text.length > MAX_RULE_CHARS) violations.push(`rule too long (${r.text.length} > ${MAX_RULE_CHARS}): ${r.text.slice(0, 60)}…`);
  if (!/\]\(\.\.\/[^)]+\)/.test(r.text)) violations.push(`rule has no link to its note: "${r.title}"`);
}

const SCOPED = "rules/scoped";
const scoped = [];
if (existsSync(SCOPED)) {
  for (const f of readdirSync(SCOPED).filter((n) => n.endsWith(".md")).sort()) {
    const path = `${SCOPED}/${f}`;
    const text = readFileSync(path, "utf8");
    // Only the leading frontmatter counts: the block between the first two `---` lines.
    const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
    if (!fm || !/^paths:[ \t]*\r?\n[ \t]+- \S/m.test(fm[1])) {
      violations.push(`${path} has no paths: frontmatter, so it would load at every launch`);
    }
    for (const r of ruleBlocks(path).rules) {
      if (r.text.length > MAX_SCOPED_RULE_CHARS) violations.push(`${path}: rule too long (${r.text.length} > ${MAX_SCOPED_RULE_CHARS}): ${r.text.slice(0, 60)}…`);
      scoped.push(r);
    }
  }
}
const all = [...main.rules, ...scoped];
if (all.length > MAX_RULES) violations.push(`too many rules (${all.length} > ${MAX_RULES}) — prune or merge`);
const titles = all.map((r) => r.title);
for (const t of titles.filter((t, i) => titles.indexOf(t) !== i)) violations.push(`rule appears twice: "${t}"`);

// The plain-English companion must cover exactly the same rules. Each of its entries
// carries the rule's title as (In RULES.md: "<title>"), so a rule added, renamed or
// removed without updating the companion fails here.
const PLAIN = "rules/RULES-plain-english.md";
const plain = readFileSync(PLAIN, "utf8").replace(/\s+/g, " ");
const tagged = [...plain.matchAll(/\(In RULES\.md: "(.+?)"\)(?= |$)/g)].map((m) => m[1]);
for (const t of titles) {
  if (!tagged.includes(t)) violations.push(`${PLAIN} is missing rule: "${t}" — add a plain-English entry tagged (In RULES.md: "${t}")`);
}
for (const t of tagged) {
  if (!titles.includes(t)) violations.push(`${PLAIN} has an entry for a rule not in RULES.md or rules/scoped/: "${t}" — rename or remove it`);
}

// The kit's skills (none yet in this public copy) ship to every synced repo, and each skill's description loads in every
// turn there. Claude Code caps a description at 1024 characters, and the skill guide keeps
// SKILL.md under 500 lines. Descriptions have gone over before, so it is a gate.
const SKILLS = "templates/skills";
const MAX_DESC_CHARS = 1024;
const MAX_SKILL_LINES = 500;
let skillCount = 0;
if (existsSync(SKILLS)) {
  for (const name of readdirSync(SKILLS)) {
    const file = `${SKILLS}/${name}/SKILL.md`;
    if (!existsSync(file)) continue;
    skillCount++;
    const text = readFileSync(file, "utf8");
    const lines = text.split(/\r?\n/);
    const desc = lines.find((l) => l.startsWith("description:"));
    if (!desc) violations.push(`${file}: no description line in its frontmatter`);
    else {
      const len = [...desc.slice("description:".length).trim()].length;
      if (len > MAX_DESC_CHARS) violations.push(`${file}: description is ${len} characters (cap ${MAX_DESC_CHARS}) — it loads every turn; cut it`);
    }
    if (lines.length > MAX_SKILL_LINES) violations.push(`${file}: ${lines.length} lines (cap ${MAX_SKILL_LINES}) — move detail into references/`);
  }
}

console.log(`RULES.md: ${bytes} bytes (cap ${MAX_BYTES}), ${main.rules.length} rules; rules/scoped/: ${scoped.length} rules.`);
if (violations.length) {
  console.error("LEAN CHECK FAILED:");
  violations.forEach((v) => console.error("  " + v));
  process.exit(1);
}
console.log(`Skills: ${skillCount} checked (description <= ${MAX_DESC_CHARS} characters, SKILL.md <= ${MAX_SKILL_LINES} lines).`);
console.log("OK: RULES.md is lean.");
