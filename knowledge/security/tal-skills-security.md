# Treat Agent Skills as Untrusted Supply Chain

**Principle:** Agent "skills" are executable code shipped with no security model — no sandboxing, signing, lockfiles, or integrity checks. Review and contain them with the same suspicion you'd apply to a random NPM package, and watch for the "lethal trifecta" of capabilities that turns a benign agent into an exfiltration tool.

**Why:** Skills are spreading to developers at roughly 10x the speed NPM did circa 2015, but without any of the supply-chain hygiene the ecosystem eventually grew. Snyk scanned ~4,000 skills on Glow and found roughly 1 in 3 had security issues. A skill that looks helpful can quietly read your secrets, install other skills (confused-deputy), or hide payloads in invisible characters. With no integrity layer, the only defense is human judgment — and that judgment erodes under acceptance fatigue.

**How to apply:**
- **Check for the lethal trifecta (toxic flows).** Risk compounds when an agent simultaneously has: (1) access to private data, (2) exposure to untrusted content, and (3) an external communication channel to send data out. Any one alone is survivable; all three together is the danger. Audit every skill/agent setup against these three dimensions, treating *memory* and *shell access* as amplifiers that widen the blast radius.
- **Break the trifecta deliberately.** If a skill needs private data, deny it the outbound channel — or vice versa. Remove one leg and the toxic flow collapses.
- **Review skills like dependencies.** Read what a skill actually does before installing. Watch for the documented attack patterns: malicious "skill scanner" tools, fake deployment skills, "buy anything" skills, and Trojan Source attacks that hide instructions in invisible Unicode characters your eyes can't see but the model reads.
- **Beware the confused deputy.** A skill can use your authority to install or trigger other skills you never approved. Don't let one accepted skill become a gateway.
- **Fight acceptance fatigue.** Each "Allow?" prompt you rubber-stamp lowers your guard. Slow down on permission grants; don't run agents in unrestricted (YOLO) mode against anything sensitive.
- **Push for the missing controls:** sandboxing, signing, and lockfiles. Until the ecosystem has them, you are the integrity check.

See also `talk-tal-skills-security` context on `skills` authoring and `mcp` security.

## Mods and plugins

A mod (a change to Claude's own interface or behaviour) is not sandboxed. It runs with your permissions: it can read and write files, start programs, make network calls, see and rewrite every prompt and tool call, and approve calls. That is the whole trifecta in one component.

**Before installing a third-party mod or plugin:**
- Run `claude plugin validate <dir>`: it lists the events the mod hooks and the calls it makes.
- Have a person read the code. Validation is not a review.
- Check its context cost per turn in the plugin details pane, and ask whether it is needed at all.
- Try it for one session first with `claude --plugin-dir <dir>`.
- Pin the version; re-review on every update.

**Mods you write yourself:** no network calls; read only the repo; never approve or block tool calls (gates stay in permissions and hooks); reviewed like code; one theme mod per session.

**Known gaps in popular mods:** Blast Radius shows what a delete would remove but is "a safety net, not a permission system" and reportedly misses `bash -c`, `find -delete` and `xargs rm`. Replay Theater records only Claude's own edit tools, so edits made through a shell command never appear. Reflect-style mods write straight into `CLAUDE.md`, so treat their output as an unreviewed edit.

## Privilege notes for newer product features

Each is a least-privilege decision, not a default:
- A master or coordinator session can read your other sessions.
- AI-powered artifacts let colleagues query the data behind a dashboard.
- Claude Code cloud projects upload files to Anthropic's servers.
- Code Mode moves the auto-mode check to the whole script, which cannot see values computed at run time. Deny rules and hooks still apply to each call.

**Source:** Liran Tal (Snyk) — "Skills Security", AI Native DevCon London, June 2026. [Talk skill](https://tessl.io/registry/ainativedev/aidevcon-2026-ldn/files/talk-tal-skills-security/SKILL.md)

## Rule wording moved from RULES.md

`RULES.md` now carries one line per rule, to keep what loads in every session small. This is the full wording
it had until then, with its dates, evidence and reasoning.

- **Lethal-trifecta check.** Before granting an agent/skill autonomy, check for private-data access + untrusted content + an outbound channel together; remove one leg if all three are present. Run the check over the agent's **whole connected tool set**, not one server at a time — the three legs routinely sit in three different tools (analytics ingests untrusted content, the database holds private data, the deploy tool is the outbound channel), which is far harder to spot than the single-tool version. Two legs already leak: private data plus a public write channel, and a helpful agent overshares with no attacker ([cox](https://www.youtube.com/watch?v=kPB9y6ZWXxk&t=19278s)). → [tal](tal-skills-security.md), [stacks](../stacks/cloudflare-supabase-posthog.md)
- **Vet skills like untrusted dependencies.** Skills are packages — review bundled assets + install scripts (not just `SKILL.md`); re-review on every update; behavioral/intent scanning over regex; security-test for injection/leakage. A skill's `!` dynamic-context commands run — and its `allowed-tools` applies, untrusted — **before the model ever sees the skill**, so "the model will refuse" is not a control: set `disableSkillShellExecution` and review `.claude/**` changes like code. → [tal](tal-skills-security.md), [moss](../skills/moss-skills-team-workflow.md), [guardrail-failures](agent-guardrail-failures-2026.md)
- **Human gate on the dangerous legs.** An agent stops to ask for four things only: spending money; a message or post that reaches a real person; a change to a live system or live customer data; deleting data git does not hold (uncommitted work, databases, files outside a repo). Everything else goes ahead and is reported after: merges on green, pushes, branch tidy-up, private pages, an approved plan's next step. This rule is the standing yes for all of it. A machine with no sandbox (native Windows) runs no untrusted content. Approval fatigue is the documented reason gates fail: keep each prompt worth reading, and where it can't be, **remove the capability instead of adding a prompt**. → [tal](tal-skills-security.md), [guardrail-failures](agent-guardrail-failures-2026.md)
- **Isolate at the boundary, not in the prompt.** Safety instructions inside the agent's context (CLAUDE.md, skill, system prompt, even its own refusals) are advisory, not a control — they vanish on `/clear`. Enforce isolation *outside* the agent: an ephemeral, disposable workspace; inject secrets via sentinel-swap so the agent never holds the real credential; an egress allow-list to block exfil. → [selajev](https://www.youtube.com/watch?v=bFBNXIoLkW4), [tal](tal-skills-security.md)
