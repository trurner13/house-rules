# Model triage: an optional kit

The lead session picks the model for each helper it starts, by judgment. **Optional:** nothing here loads in any repo
until that repo copies it in, and the sync script does not lay it down. It applies the adopted rule *Triage the models and
agents for each job*. The reasoning and the evidence are in
[opus-drives-cheaper-helpers](../../knowledge/agents/opus-drives-cheaper-helpers.md).

**Triage is open.** No tier table, no routing hook, no guard on cheap edits. An earlier version of this kit had all three:
a hook refused cheap models on the general helpers, and so pushed most helper work onto Opus, the opposite of triage. It
is retired; what it taught is in the note above.

## What is in the kit

| File | Goes to | What it does |
|---|---|---|
| [`model-policy.md`](model-policy.md) | `.claude/rules/` | The rule: name a model on every helper call, chosen per job. Set the date on its second line |
| [`agents/scout.md`](agents/scout.md) | `.claude/agents/` | Usually Haiku. Reads and searches: no editing, no shell |
| [`agents/light-editor.md`](agents/light-editor.md) | `.claude/agents/` | Usually Sonnet. Edits files: no shell |
| [`agents/reviewer.md`](agents/reviewer.md) | `.claude/agents/` | Any model, named per call. Reviews read-only: no editing, no shell, no web, so the multi-model review can run on several models at once |
| [`agents/web-researcher.md`](agents/web-researcher.md) | `.claude/agents/` | Usually Sonnet. Web only: it cannot read the repo, so private data, untrusted content and a way out never meet in one agent |

The helpers' tool lists are least privilege, not triage: they hold whichever model runs them.

## How to adopt it

1. Copy the files as the table says.
2. If the repo took the earlier version of this kit, remove the `check-helper-model` entry from `hooks.PreToolUse` in
   `.claude/settings.json`, and delete `.claude/hooks/check-helper-model.py`, `.claude/hooks/guard-light-editor.py` and
   `.claude/protected-paths.txt`.
3. Add one line to `agent-constraints/triage-conventions.md`, before its last step: name the model for any helper you
   start, chosen for that job (`.claude/rules/model-policy.md`).

## What it cannot do

- **A session cannot change its own model.** Triage decides for the helpers it starts, not for itself.
- **Nothing checks the choice.** The rule asks for a model on every call; only reading the session logs now and then shows
  whether that is happening. A helper started with no model named runs on the session's own model, unless the machine sets
  `CLAUDE_CODE_SUBAGENT_MODEL`.
