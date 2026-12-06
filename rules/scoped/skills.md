---
paths:
  - "**/SKILL.md"
  - "**/skills/**"
  - "**/.claude/agents/**"
  - "**/.claude/commands/**"
  - "**/.mcp.json"
  - "**/mcp/**"
  - "**/*mcp*/**"
  - "**/*-mcp.*"
  - "**/*_mcp.*"
---

# Guardrails: Skills, tools and MCP servers

> Part of the adopted rules ([RULES.md](../RULES.md)), split out because it matters only when skills, agent definitions, commands and MCP tool code
> are touched: the `paths:` above make Claude Code load it then, not at every launch.

- **Skills are code.** Single responsibility; version-controlled in the repo, never on the account or machine (a personal skill silently beats a repo skill of the same name; set `syncClaudeAiSkills: false` in user settings); shipped with evals as the quality floor (a new capability ⇒ a new eval); provenance/version tracked; extend third-party skills rather than editing them. Shape, per the open Agent Skills standard: `<name>/SKILL.md` with `name` (equal to the folder name) + `description` frontmatter, body **<500 lines**, detail in `references/`; `evals/` is our convention, not the standard. Author with the `skill-creator` skill. → [podjarny](../../knowledge/skills/podjarny-skills-are-the-new-code.md), [moss](../../knowledge/skills/moss-skills-team-workflow.md), [repo-structure](../../templates/repo-structure.md)
- **Design tools/skills for the agent.** Few, consolidated tools loaded on demand (deferred loading cut tool context 85% in Anthropic's tests), not many narrow ones; intent-revealing names + model-facing descriptions; an explicit typed contract (not raw output to infer from); meaningful/technical errors so the agent self-corrects; separate destructive actions from drafting — a tool's own read-only/destructive labels are untrusted, so the separation is enforced on our side; never expose a tool the agent shouldn't use; validate critical actions at the tool-call boundary via hooks, which tighten but cannot loosen and do not block on timeout. → [firtman](../../knowledge/mcp/firtman-web-mcp-agentic-web.md), [luebken](../../knowledge/agents/luebken-embedding-pi-coding-agent.md)
