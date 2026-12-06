# Triage the model for each job, by judgment

> **Adopted as the rule *Triage the models and agents for each job*.** Later rewritten: triage is open, with no tiers,
> defaults or hooks forcing the choice, because there is too much nuance for a table. The enforced version that ran
> before it (a tier table, a routing hook and a guard on cheap edits) is retired; what it taught is under *What the
> enforced version showed* below.

> **Opus leads, Sonnet builds.** A trial made Sonnet the lead to save tokens; it was ended after a day because Sonnet's
> mistakes cost rework. Opus is the session model (on the standard context window, not the 1M one, which let sessions
> bloat), and an unnamed helper can be pointed at Sonnet with `CLAUDE_CODE_SUBAGENT_MODEL=sonnet` as the one default.
> Still name the model on every call. The built-in `opusplan` setting (Opus in plan mode only, Sonnet otherwise) was
> considered and rejected: every reply outside plan mode would still come from Sonnet. The order behind every choice is
> safety, correctness, tokens, speed (see [interaction-style §6](../prompting/interaction-style.md)).

**Principle:** the lead session chooses the model for every helper it starts, one job at a
time, weighing what the job needs (judgment, breadth, how costly a mistake is) against what
it costs. Haiku, Sonnet, Opus and Fable are all open for any job. What comes back is a draft
until the lead has checked it.

**Why:** most of the tokens in a long session go on legwork: sweeping files, reading logs,
mechanical edits. A cheaper model often does that well enough, at a fraction of the price,
and only its conclusion reaches the main context. But which jobs qualify depends on
details no table captures, so the choice is left to the model doing the triage.

## The one failure to design against: not choosing

A helper started with no model named runs on the lead's model. With the lead on Opus, that
is Opus for everything, without anyone deciding it. A month of one team's session logs
showed exactly that: the large majority of helper turns ran on Opus, many helpers were
started with no model named, and helper files that named no model always inherited Opus.
No cheap helper's work was ever logged as needing a redo, so there was no evidence the
cheaper models were failing; they were simply not being chosen.

So the habit is: **name the model on every helper call, and mean it.** A persona or helper
file may carry a `model:` line as its usual choice; the lead overrides it per call when the
job calls for it.

## Limits that still hold

- **Default to one agent.** Splitting work that depends on itself costs up to 10x for worse
  results. The saving exists only for genuinely independent jobs.
- **Check before relying on it.** A helper's search is spot-checked against one file; a
  helper's edit is read as a diff and run through the gates like any other change.
- **The adversarial review is its own rule.** It still runs on several models at once
  (Sonnet and Haiku; Opus added for full-review changes, Fable only when a person asks), because one model family
  shares blind spots. That is about review diversity, not cost.
- **Prove correct before going cheaper.** A job moves to a cheaper model, or has its context trimmed, for good only
  once there is a check that says what a correct result for that kind of job looks like. Without one, a saving and a
  silent drop in quality look the same. Tessl cut its cost per PR from about $75 to $13 this way, by its own account,
  and only after the checks existed ([podjarny](https://www.youtube.com/watch?v=kPB9y6ZWXxk&t=3956s), 01:05:56).

## What the enforced version showed

- **A hook that forbids cheap models on the general helpers pushes everything to Opus.** The
  routing hook allowed Haiku and Sonnet only on three narrow helpers, so any job that did not
  fit them went to Opus by elimination. Forcing a choice and fencing the cheap options
  produced the opposite of triage.
- **Fixed tool lists are still worth having.** The kit's `scout` (reads only), `light-editor`
  (edits, no shell), `reviewer` (read-only) and `web-researcher` (web only, cannot read the
  repo) stay in [templates/model-policy/](../../templates/model-policy/README.md) as ready-made helpers. Their limits
  are about least privilege and the lethal trifecta, not about which model runs them.

## Measuring it

Keep a log line per helper call (which model, which job), and look at the share of helper
turns per model now and then; if it drifts back to nearly all Opus with no reason, the habit
has lapsed.

**Source:** Anthropic,
[optimising for cost and intelligence](https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence);
the October research pass, rules 35 and 36 in
[research-rules-still-current-2026-10](../research-rules-still-current-2026-10.md).

## Rule wording moved from RULES.md

`RULES.md` now carries one line per rule, to keep what loads in every session small. This is the full wording
it had until then, with its evidence and reasoning.

- **Triage the models and agents for each job.** Opus leads the session and picks, by judgment, the model for every helper it starts, per job, weighing need against cost (Haiku, Sonnet, Opus, Fable); building, searching and review usually go to Sonnet or Haiku. No tiers or hooks force it; the one default: an unnamed helper runs on Sonnet. Name it anyway: unchosen, most helper work ran on Opus. Check a helper's result before using it. Dependent steps stay with one agent: splitting them costs up to 10x for worse results (2026 evidence). Fan out for independent pieces and for review. Every agent, CI agents included, runs observably with tightly-scoped permissions. → [model-triage](opus-drives-cheaper-helpers.md), [research 2026-10](../research-rules-still-current-2026-10.md)
