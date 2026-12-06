# Triage picks the model for each helper, by judgment

In force from YYYY-MM-DD, from the guardrails' optional kit `templates/model-policy/`; it applies the rule *Triage the
models and agents for each job*.

There is no table and nothing forces a tier: there is too much nuance for fixed rules, so the lead decides.

1. **Choose a model for every helper you start, and name it on the call.** Weigh what the job needs (judgment, breadth,
   how costly a mistake would be) against what it costs. Haiku, Sonnet and Opus are all open for any job;
   Fable only when a person asks (see 5).
2. **Never leave it unnamed.** An unnamed helper silently runs on your own model, so with an Opus lead almost all helper
   work ends up on Opus without anyone deciding it.
3. **Work that depends on itself stays in one agent.** Choosing a model is no reason to split it; independent work still runs
   in parallel.
4. **Treat a helper's result as a draft:** spot-check a search against one file, read an edit as a diff.
5. **Opus leads; building, searching and reviewing usually go to Sonnet or Haiku helpers.** Opus is the session model: it
   talks to the person, plans and decides. If the machine sets `CLAUDE_CODE_SUBAGENT_MODEL=sonnet`, an unnamed helper runs
   on Sonnet, but name the model on the call anyway. An agent file whose `model:` line says `inherit` gets the session's
   model. Fable only rarely, for deeply technical work, and when a person asks. The priority order behind the choice is safety, correctness,
   tokens, speed: pay for a stronger model only when a cheaper one would put correctness at risk.

The kit's helpers are ready-made, with fixed tools: `scout` (reads only), `light-editor` (edits, no shell), `reviewer`
(read-only, model named per call) and `web-researcher` (web only, cannot read the repo). The `model:` in each file is its
usual choice; name a different one on the call when the job calls for it.
