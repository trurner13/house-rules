# Repo structure standard

How every AI-first repo should be laid out so Claude Code (and agents) reliably
find what they need. Verified against the Claude Code documentation current at
June 2026.

## Recommended layout

```
<repo>/                            # lowercase-with-hyphens: <product>-<part>
├── README.md                      # for a HUMAN with no AI tool: what, setup, run, test, deploy
├── CLAUDE.md                      # lean entry point — repo nuance only
│                                  #   (copy templates/new-repo-CLAUDE.md; guardrails auto-load from .claude/rules/)
├── SPEC.md                        # the approved spec — the durable source of truth
├── <code folder>/                 # src/, app/, the Python package… — whatever the framework expects;
│                                  #   the README names it
├── docs/                          # every other document: briefs, plans, reference PDFs
├── scripts/                       # build/deploy/setup scripts — each runnable by hand
├── tests/
├── .claude/
│   ├── rules/                     # modular rules, one topic per file (all auto-loaded)
│   │   ├── 00-guardrails.md       #   VENDORED shared rules — synced from house-rules (don't hand-edit)
│   │   ├── guardrails-<area>.md   #   VENDORED path-scoped shared rules (infra, skills, ci) — load only for matching files
│   │   ├── <topic>.md             #   always-on (no frontmatter)
│   │   └── <area>.md              #   path-scoped: YAML `paths:` globs → loads only when matching files are touched
│   ├── skills/
│   │   └── <skill-name>/
│   │       ├── SKILL.md           # UPPERCASE; frontmatter name+description; body <500 lines
│   │       ├── references/        #   detailed docs, loaded on demand
│   │       └── evals/             #   trigger/behaviour evals
│   ├── agents/
│   │   └── <name>.md              # custom subagents — a single .md file; identity from the `name:` frontmatter
│   ├── settings.json              # team settings: permissions, hooks, env,  → COMMIT
│   │                              #   "autoMemoryEnabled": false
│   ├── settings.local.json        # personal / machine overrides            → GITIGNORE
│   ├── hooks/                     # hook scripts referenced by settings.json → COMMIT
│   │   ├── session-start.py       #   prints the work-state digest into context
│   │   └── session-end.py         #   copies the transcript to the session archive
│   └── worktrees/                 # per-session isolated checkouts           → GITIGNORE
│       └── <issue-id>/            #   the ONLY place worktrees live; removed once the branch merges
├── .githooks/                     # VERSIONED git hooks                      → COMMIT
│   ├── commit-msg                 #   rejects a checkpoint with no Next-Step: trailer
│   └── pre-commit                 #   refuses to commit over an unresolved conflict
│                                  #   activate per clone: git config core.hooksPath .githooks
├── agent-constraints/             # phase conventions: triage / planning / adversarial / implementation,
│                                  #   plus session-lifecycle + issue-tracker (cross-cutting)
│                                  #   (start from templates/agent-constraints/)
├── issues/                        # THE issue tracker: one file per issue    → COMMIT
│   ├── <YYYY-MM-DD-xxxx>.md       #   open issues — status, next, log
│   └── archive/                   #   done / dropped, moved with `git mv`
├── .worktreeinclude               # gitignored files to copy into each worktree (.env etc.) → COMMIT
├── .mcp.json                      # project MCP servers                      → COMMIT
└── CLAUDE.local.md                # personal project notes                   → GITIGNORE
```

## Principles (each ties to an adopted rule)

- **Lean `CLAUDE.md`** — it loads every session, so keep it small (a map, not a
  dump); push detail into `.claude/rules/` or `.claude/skills/`. *(adopted: token efficiency)*
- **Path-scoped rules** — a file in `.claude/rules/` with `paths:` frontmatter
  (globs) loads **only** when Claude touches matching files → saves context. Rules
  without `paths:` load every session.
- **Skills are code** — `.claude/skills/<name>/SKILL.md`, single responsibility,
  committed, lint + eval'd; extend third-party skills rather than editing them. *(adopted: skills are code)*
- **Commit vs gitignore** — commit `CLAUDE.md`, `.claude/rules/`, `.claude/skills/`,
  `.claude/agents/`, `.claude/settings.json`, `.mcp.json`, `issues/`, `.worktreeinclude`;
  gitignore `.claude/settings.local.json`, `.claude/worktrees/` and `CLAUDE.local.md`.
  No local-only setup. The same test applies to the rest of the repo — see
  [What must be committed, what may be ignored](#what-must-be-committed-what-may-be-ignored).
  *(adopted: a fresh clone is the deliverable / skills are code)*
- **The issue tracker is in the repo** — `issues/<id>.md`, one file per issue, holding
  the status and transition log for *every* open issue, not just the one being worked.
  It is the on-disk state that lets the triage→merge flow survive a new session.
  *(adopted: one issue, one file — see [agent-constraints/issue-tracker.md](agent-constraints/issue-tracker.md))*
- **Worktrees are hidden, gitignored, short-named and self-cleaning** — Claude Code
  creates them under `.claude/worktrees/<name>/`; name them after the issue id so
  `--worktree <id>` reopens the existing one instead of creating a rival. **Never create
  them as folders beside the repo** (`<repo>.wt-<task>`): that is how one machine ended
  up with ~30 of them and nobody could tell live work from finished. Once a worktree's
  branch merges, remove it (without `--force`). Gitignoring keeps them out of `git
  status`; it does **not** protect them from `git clean -ffdx`, so never run that. Tell
  test runners and linters to skip the folder — Vitest and Jest don't by default.
  `.worktreeinclude` carries `.env`-style gitignored files into each new worktree.
  *(adopted: parallelise by default, isolated environment per agent — see [agent-constraints/session-lifecycle.md](agent-constraints/session-lifecycle.md))*
- **Hooks for hard guarantees** — anything that MUST happen every time goes in a
  hook (in `settings.json`), not an advisory rule. *(adopted: deterministic guardrails)*
- **Git hooks are versioned, not hidden.** Put them in `.githooks/` and commit them;
  `.git/hooks/` is not version-controlled, so hooks living there exist on exactly one
  machine. The catch: `core.hooksPath` is *local* config, so **every clone must run
  `git config core.hooksPath .githooks` once** or they silently do nothing. Prefer a git
  hook over a harness hook where either would work — a git hook has no override, applies
  to human commits too, and doesn't depend on the agent's version.
- **One source of truth, vendored** — the source of truth stays `rules/RULES.md` in
  the guardrails repo, but each repo carries a **synced copy** at
  `.claude/rules/00-guardrails.md` (Claude Code auto-loads it), plus `guardrails-<area>.md` copies of
  `rules/scoped/` that load only when matching files are touched. This is what makes the
  rules work on any machine with a plain clone — no `~` import, no global setup. Don't
  hand-edit the vendored copy; re-sync it (`scripts/sync-guardrails.ps1`) when rules
  change. *(adopted: token efficiency / single source of truth)*
- **No private memory** — commit `"autoMemoryEnabled": false` in `.claude/settings.json`.
  Anything worth remembering is a repo edit. *(adopted: durable knowledge lives in the repo)*
- **Sessions are kept** — the same file sets `"cleanupPeriodDays": 3650`; a repo that opts
  in also wires the `SessionEnd` hook (`session-end.py`, off by default) that copies each
  transcript to `~/.claude/session-archive/<repo>/`. Without the setting, Claude Code deletes
  transcripts after 30 days. *(adopted: retain all sessions)*
- **One runtime for the harness hooks: Python, launched by uv.** `settings.json` runs each
  hook as `uv run --no-sync python .claude/hooks/<hook>.py`, so **uv is the one installer a
  consumer repo needs on either OS** (Windows, Linux, macOS). The hooks are standard library
  only (Python 3.9+) and uv fetches an interpreter where none is installed. In a Python
  project uv uses the project's `.venv` without syncing it (on a fresh clone it creates an
  empty one); in a repo with no Python project it uses whatever interpreter it finds and
  prints a harmless `--no-sync has no effect` warning on stderr. The PowerShell hooks were
  retired on 2026-10-30 because the kit did not load on Linux. Git hooks stay POSIX `sh`.
- **Hook timeouts are generous and output is streamed** — on timeout Claude Code discards
  *everything* a hook printed, so the digest hook has 120 s (the platform default is 600 s)
  and prints most-important-first. Never set `"attribution": false` in a committed settings
  file: a Claude Code older than 2.1.281 then ignores the *whole* file, guard keys and hooks
  included; use the object form if a custom trailer is wanted. `permissions.defaultMode`
  cannot be set to `auto` or `bypassPermissions` from a project file (since 2.1.257), which is
  the safety property a committed file relies on.
- **No sign-off on configuration changes** — the hooks no longer require a
  `Config-Reviewed-By:` trailer (owner's decision, 2026-11-07). Read a fresh clone's
  `.claude/` before opening it in an agent: its SessionStart hook runs the moment it opens.
- **Worktree names, two caveats** — since Claude Code 2.1.208 reopening a *clean* named
  worktree that has no commits of its own resets it to the default branch, so "name it after
  the issue to reopen it" holds only once the worktree has a commit; and `--worktree "#1234"`
  reserves the name `pr-1234`. A subagent working in a worktree does not load that worktree's
  `CLAUDE.md` or `.claude/rules/`.
- **`AGENTS.md`** — Claude Code reads it only when no `CLAUDE.md` exists (2.1.277). A repo that
  wants both keeps `CLAUDE.md` and `@`-imports the shared file; otherwise one of them is ignored.
  Re-examined on these facts 2026-10-12: the August decision stands — `CLAUDE.md` only, because
  all AI-first work here runs on Claude Code. Revisit when a second tool is actually in use.
- **Skills run no shell on load** — commit `"disableSkillShellExecution": true` in the same
  file: a skill's `!` commands otherwise run before the model ever reads the skill.
  *(adopted: vet skills like untrusted dependencies)*
- **Phase-split constraints** — keep the agent flow (triage → plan → adversarial
  review → implement) as separate files in `agent-constraints/`, alongside the two
  cross-cutting ones (`session-lifecycle.md`, `issue-tracker.md`); the lean `CLAUDE.md`
  points to the right one per phase. *(inspired by `swamp`; start from
  [agent-constraints/](agent-constraints/README.md))*
- **Verification gate** — after work, run the repo's full check/lint/format/test/
  build chain; nothing proceeds on red.
- **Auto-merge with an escape hatch** — gates green → auto-merge; a `hold` label
  blocks it when a human wants to step in.
- **Dual output mode** — every command/endpoint supports a structured
  machine-readable (JSON) output mode alongside human output. *(adopted: logs are for the agent)*

## Naming

One convention, so any repo can be navigated without learning it first. *(adopted: name
things one way)*

| Thing | Convention | Example |
|---|---|---|
| Repo | `lowercase-with-hyphens`, `<product>-<part>`. The same name on GitHub and on disk. No capitals, underscores, version numbers or `2` suffixes | `acme-api`, `acme-admin-web` |
| Root | Only the entry documents a person looks for first (`README.md`, `CLAUDE.md`, `SPEC.md`, and `LICENSE`/`CHANGELOG.md` where used) plus tool config and lock files | — |
| Shared folders | `docs/`, `scripts/`, `tests/`, `issues/`, `.claude/`, `.github/`, `.githooks/`, `agent-constraints/` | — |
| Code folder | Whatever the framework expects; the README says which | `src/`, `app/`, `<package>/` |
| Branch | `<type>/<issue-id>-<slug>`, type one of `feat`, `fix`, `docs`, `chore`, `spike` | `fix/2026-09-15-a3f1-consent-banner` |
| Worktree | `.claude/worktrees/<issue-id>` | `.claude/worktrees/2026-09-15-a3f1` |
| Issue file | `issues/<YYYY-MM-DD-xxxx>.md` — see [issue-tracker](agent-constraints/issue-tracker.md) | `issues/2026-09-15-a3f1.md` |
| Docs and scripts | `kebab-case` | `deploy-app.ps1`, `docs/checkout-spec.md` |
| Code files | The language's own convention | `OrderService.cs`, `order_service.py` |

- **Nothing loose at the root.** Briefs, specs, PDFs and Word documents go in `docs/`.
  Large binaries follow the ignored-loudly rule below. Temporary output goes in a
  gitignored folder or nowhere: a root full of `tmp*` folders, zips and exports hides the
  files that matter. (One real repo had ~70 leftover agent temp folders at its root.)
- **Claude Code's own worktree branch is `worktree-<name>`**, which breaks the branch
  convention. Create the branch with the right name first, or rename it before pushing.
- **Renaming an existing repo is a tracked issue, done when it is next worked on.**
  Not a sweep: a rename breaks more than it looks like it should. The checklist:
  1. Close every worktree.
  2. Rename on GitHub, which redirects the old URL but should not be relied on, and
     update each clone's remote.
  3. Rename the local folder.
  4. Fix CI, deploy and infrastructure references to the old name.
  5. Fix links from other repos, including vendored guardrail links.
  6. Accept that past Claude sessions are keyed to the old folder path and won't follow.

## Usable by a human

AI-first means agents *write* the code. It does not mean only agents can *use* it. A repo
that only works when Claude drives it has a single point of failure and can't be handed
over. *(adopted: usable by a human without Claude)*

- **The README is for a person with no AI tool.** What the repo is and who it's for;
  how to set it up, run it, test it and deploy it, as commands to copy and paste; the
  "What this clone can't give you" section. `CLAUDE.md` is for the agent and doesn't
  count.
- **Every script runs by hand.** `scripts/` entries take arguments and print usage; none
  assumes an agent is the caller.
- **Nothing a human needs lives only in agent machinery.** If a skill, hook or subagent
  does real work, the README says what it does and how to do the same thing without
  Claude, or the script it wraps can be run directly.
- **Agent-readable is not human-unreadable.** Structured logs with error codes and
  runbook links (the logging rule) serve both. The rule is against output only a
  machine can follow, not against structure.
- **The test** pairs with the fresh-clone test below: someone who has never seen the
  project clones it and gets it running from the README alone.

## What must be committed, what may be ignored

The test is a **fresh clone on a machine that has never seen this project**. If a
competent person — or an agent — can't clone it, run the documented setup and get a
working project, the handover has failed; and the missing piece is nearly always a file
somebody ignored on purpose and never thought about again. `.gitignore` is not a tidiness
setting. It is a promise that everything listed in it is **regenerable, per-machine, or a
secret**. Anything else in there is a defect.

### Always committed

These are the ones that actually go missing:

- **The whole `.claude/` kit** bar the two per-machine files — rules, skills, agents,
  hook scripts, `settings.json`. A blanket `.claude/` is the single most common cause of
  a broken handover: every guardrail then exists on exactly one machine. (Found in
  an onboarded ops repo, 2026-08-24 — the kit installed, reported success, and would have vanished
  on the next clone. `sync-guardrails.ps1` has failed the run on this since.)
- **`.githooks/`** — plus the activation step in the README, because `core.hooksPath` is
  *local* config: a clone that never runs `git config core.hooksPath .githooks` silently
  has no hooks at all.
- **Lock files** — `package-lock.json`, `pnpm-lock.yaml`, `poetry.lock`, `Cargo.lock`,
  `Gemfile.lock`. Without them the next machine resolves a different dependency set, and
  "works on mine" becomes unfalsifiable.
- **`.env.example`** carrying *every* key the app reads, each with a safe default or a
  comment saying where the real value comes from. A bare `.env*` pattern eats it — see
  the negation trap below.
- **Version pins and shared editor config** — `.nvmrc`, `.tool-versions`,
  `.python-version`, `.editorconfig`, and the project-level `.vscode/settings.json` /
  `extensions.json` / `launch.json`. Ignore `.vscode/*` and re-include those three;
  never blanket-ignore the folder.
- **CI, build and infrastructure config** — workflows, build and deploy scripts, IaC.
  If the pipeline can't be rebuilt from the clone, it isn't handed over.
- **Migrations and seed data.** A schema nobody can rebuild is not a deliverable.
- **Test fixtures, golden files and small runtime assets** — routinely killed by a
  blanket `data/`, `fixtures/`, `assets/`, `*.csv` or `*.json` ignore.
- **Generated code — unless the build regenerates it.** Checked-in API clients,
  protobuf stubs, generated types. "It's generated" earns an ignore only if you can
  point at the step *in this repo* that reproduces it on a fresh clone. If you can't, it
  stopped being generated output the day the tool was last run by hand: it is now a
  source file nobody wrote, and it ships.
- **Intent, not just code** — `SPEC.md`, ADRs, `issues/`, `agent-constraints/`. Code
  without the why is a rewrite, not a handover.
- **Empty-but-required directories.** Git tracks files, not directories: commit a
  `.gitkeep` or create the directory in the setup script.

### Ignored — and nothing else

- **Real secrets** — `.env`, `*.pem`, `*.key`, service-account JSON, `.npmrc` /
  `.pypirc` holding tokens. If one is committed by accident, **rotate it**: deleting the
  file does not unpublish it, and neither does ignoring it afterwards.
- **Per-machine state** — `.claude/settings.local.json`, `CLAUDE.local.md`,
  `.idea/workspace.xml`, `.DS_Store`, `Thumbs.db`.
- **Regenerable output and caches** — `node_modules/`, `dist/`, `build/`, `target/`,
  `__pycache__/`, `.venv/`, coverage and test caches.
- **Agent scratch** — `.claude/worktrees/`.
- **Large binaries and datasets — ignored *loudly*.** They stay out of the repo (every
  clone would carry them forever, in every version they ever had), but each one gets a
  committed line saying what it is, roughly how big, where it lives, and **who grants
  access**. An ignored 2 GB dataset with no note is indistinguishable from a lost one.
  When one turns up, ask rather than assume: *should this live in shared drive storage,
  with its link committed here?* Usually yes — a link in the repo is findable by anyone
  who clones it; a file on somebody's laptop is findable by nobody. (Git LFS is the
  alternative when the file must match a specific commit.) And a link is not access:
  name the owner, or the next person gets a URL and a permission error.

Whatever a clone genuinely cannot contain — secrets, licensed data, large files — gets a
**"What this clone can't give you"** section in the README. One line each: what it is,
where it lives, who grants access. That section *is* the handover for everything the repo
can't hold, and it takes a minute to write:

```
## What this clone can't give you

- Production secrets — 1Password vault "acme-prod". Ask Dana.
- Training data (~2 GB) — Drive: <link>. Request access from Dana.
- Staging DB dump (~400 MB, refreshed weekly) — Drive: <link>. Self-serve.
```

Silence is the bug: "we're missing the training data, ask Dana" is a five-minute problem;
"something's missing and nobody knows what" is a fortnight.

### Never blanket-ignore a directory that also holds committed files

Git **cannot re-include a file whose parent directory is excluded**, so this does
nothing at all — the rules stay ignored and nothing warns you:

```
.claude/            # WRONG: excludes the directory itself
!.claude/rules/     # never reached
```

Exclude the *contents* instead, then re-include:

```
.claude/*
!.claude/rules/
!.claude/skills/
!.claude/agents/
!.claude/hooks/
!.claude/settings.json
```

The same shape applies to `.vscode/*` + `!.vscode/settings.json`, and to `.env*` +
`!.env.example`.

### Three more that fail silently

- **Machine-global ignores are invisible in the repo.** `core.excludesFile`
  (`~/.gitignore_global`) and `.git/info/exclude` are not committed and not shared. A
  file ignored there never shows up in *your* `git status` and is absent from every
  clone — precisely the "the file I expected isn't there" failure, and reading the
  repo's `.gitignore` will never explain it.
- **Ignoring never untracks; untracking is invisible.** `.gitignore` only affects files
  git isn't already tracking. `git rm --cached <file>` drops it from the repo but leaves
  it on your disk, so the author keeps working against a file that stopped existing for
  everyone else — indefinitely, with a clean `git status`.
- **A `.gitignore` copied from a template is someone else's promise.** Generic templates
  ignore `config/`, `*.local`, `data/`, `build/` — reasonable defaults that quietly eat
  a real config file, a fixture set or a checked-in build the moment your project's
  layout differs.

### Never hard-code a branch or a worktree

A worktree is usually named after its branch (`C:\<repo>-wt-<branch>`,
`.claude/worktrees/<name>`), and agents write the absolute path they are standing in.
Every such path is a time bomb: the branch merges, the worktree is removed, and every
script, launcher and default that named it stops working — or, worse, keeps reading a
stale copy that someone forgot to delete. In one repo, over a hundred scripts hard-coded
one worktree and three more pointed at older ones.

- **Derive the root from the file's own location.** Python
  `Path(__file__).resolve().parents[n]`; PowerShell `$PSScriptRoot`; cmd `%~dp0`; shell
  `$(dirname "$0")`. Data locations come from the repo (committed) or from config/env
  with a repo-relative default — never from a machine path.
- **Comments too.** A launch hint in a comment gets copy-pasted; write `<repo>`.
- **Code never branches on a branch.** Product code and tests never name a branch.
- **Records are exempt.** A handover, decision page or log may say where a file *was*
  when it was written — that is history, not a dependency.
- **Enforce it.** A test walks the tracked runnable files (code, launchers, config) and
  fails on any path into a worktree (`-wt-` folders, `worktrees/`), and on a branch name
  in product code. A `tests/test_no_worktree_paths.py` that walks tracked runnable files is
  the reference shape.

### Verify with git, not by reading

The `.gitignore` text is not the answer: negations, nested ignore files, precedence and
global excludes decide it. Ask git — the same reason a command gate must evaluate the
expanded command rather than the raw string.

Is a file that must ship actually reachable? (Prints the exact rule doing the ignoring;
no output means "not ignored", which is what you want.)

```bash
git check-ignore -v -- .claude/rules/00-guardrails.md .env.example package-lock.json
```

What is git hiding on this machine? Read it once before any handover — the surprises are
the point.

```bash
git ls-files --others --ignored --exclude-standard
```

Where do this machine's private ignore rules live?

```bash
git config --get core.excludesFile && cat .git/info/exclude
```

And the only honest test, which the three above merely approximate — clone into a
directory the project has never run in, then run the documented setup and the build:

```bash
git clone <repo> ../handover-check
```

Anything that fails names a file that should have been committed.

### The executable version

Three commands is three chances to forget one, and prose has already failed at this
once. `check-committed.py` runs all of it and fails loudly. It ships with
`sync-guardrails.ps1 -Init`, `pre-commit` calls it whenever the ignore surface changes,
and CI runs it on every push:

```bash
python scripts/check-committed.py             # would a fresh clone work?
python scripts/check-committed.py --ci        # CI: advisories fail too
python scripts/check-committed.py --handover  # everything git is hiding, before handover
python scripts/check-committed.py --json      # same answer, typed, for an agent
```

It asks git for every verdict and never reads `.gitignore` as text. What it emits:

| Code | Means |
|---|---|
| `IGNORED_MUST_SHIP` | A file that must ship is ignored. Names the exact rule and its source |
| `IGNORED_MUST_SHIP_DIR` | The directory is ignored, so files already in it stay but every **new** one vanishes silently |
| `MACHINE_LOCAL_IGNORE` | Hidden by `.git/info/exclude` or the machine-global excludes file — invisible in your `git status`, absent from every clone |
| `UNTRACKED_MUST_SHIP` | Exists on disk, never committed |
| `BROKEN_NEGATION` | A `!` line that cannot work because a parent directory is excluded |
| `MISSING_COUNTERPART` | A `.env` with no committed example |
| `LARGE_TRACKED_FILE` | A big file **is** committed — permanent, every clone pays forever |
| `UNDOCUMENTED_LARGE_IGNORED` | Big ignored files and no "What this clone can't give you" section |

Per-repo additions and deliberate exemptions go in a `.must-commit` file at the root —
one path or directory per line, a leading `-` to exempt. The exemption form is
load-bearing: a gate that cannot be right about a legitimate exception gets bypassed
wholesale, which is worse than one that never runs.

## To start a repo

1. Copy [`new-repo-CLAUDE.md`](new-repo-CLAUDE.md) → `<repo>/CLAUDE.md`, fill the placeholders.
2. Vendor the rules: `scripts/sync-guardrails.ps1 -Repo <path-to-repo>` (creates `.claude/rules/00-guardrails.md`). Commit it.
3. Add more `.claude/rules/` and `.claude/skills/` as the repo grows (path-scope where you can).
4. Commit `.claude/settings.json`; gitignore `.claude/settings.local.json` + `CLAUDE.local.md`.
5. Verify with `/memory` (`00-guardrails.md` loaded) and `/doctor`.
6. On every fresh clone of any repo, read `.claude/`, `.mcp.json` and `.githooks/` **before**
   opening it in an agent: the SessionStart hook runs on open.

## Rule wording moved from RULES.md

`RULES.md` now carries one line per rule, to keep what loads in every session small. This is the full wording
it had until then, with its dates, evidence and reasoning.

- **Standard repo structure.** Lay out every repo to the standard `.claude/` layout — a lean `CLAUDE.md`, the guardrails vendored as `.claude/rules/00-guardrails.md` (auto-loaded, no import line), path-scoped rules in `.claude/rules/`, skills in `.claude/skills/`, custom subagents in `.claude/agents/`, committed `settings.json` (gitignore `settings.local.json`), hooks for hard guarantees. → [repo-structure](repo-structure.md)
- **Name things one way.** Repos are `lowercase-with-hyphens`, `<product>-<part>` (`acme-api`), the same on GitHub and on disk. The root holds only entry docs (`README.md`, `CLAUDE.md`, `SPEC.md`) and config, beside shared `docs/`, `scripts/`, `tests/`, `issues/`; the code folder follows its framework and the README names it. No loose documents, archives or temp folders at the root. Branches are `<type>/<issue-id>-<slug>`; docs and scripts are kebab-case, code follows its language. Existing repos are renamed when next worked on, as a tracked issue. → [repo-structure](repo-structure.md)
- **Usable by a human without Claude.** AI-first means agents *write* the code, not that only agents can *use* it. The README tells a person with no AI tool what the repo is and how to set up, run, test and deploy it in plain commands; every script runs by hand; nothing a human needs lives only in `.claude/`, a skill, a hook or agent memory. The test: clone it and get it running from the README alone. → [repo-structure](repo-structure.md)
- **A fresh clone is the deliverable.** Anything a new machine needs to build, run, test or *understand* the project is committed, the spec, `issues/` and the whole `.claude/` kit included. Ignore only what is regenerable, genuinely per-machine (`settings.local.json`, `CLAUDE.local.md`, `.claude/worktrees/`) or secret; anything else in `.gitignore` is a defect. What a clone can't hold (secrets, large datasets) gets a *What this clone can't give you* section in the README: what it is, where it lives, who grants access. → [repo-structure](repo-structure.md)
- **Ask git what's ignored — never read `.gitignore`.** `git check-ignore -v <path>` is the only authority: nested ignore files, `.git/info/exclude` and machine-global excludes all decide the answer, and none show in the repo's `.gitignore`. Before any handover, read `git ls-files --others --ignored --exclude-standard`, then prove it by cloning clean and running the documented setup. The traps (negations under an excluded folder, ignoring never untracks) are in the note. → [repo-structure](repo-structure.md)
- **Never hard-code a branch or a worktree.** No path, import root, default or launcher names a branch or the worktree it lives in (`C:\repo-wt-feature`, `.claude/worktrees/…`, `feat/2026-…`): it breaks the day the branch merges and the worktree goes — one repo had over a hundred scripts that did. Code finds its repo from its own location (`Path(__file__).parents[n]`, `$PSScriptRoot`, `%~dp0`, `$(dirname "$0")`) or from config, and a test fails on a worktree path in any runnable file. Records (docs, decision pages) may still say where a file *was*. → [repo-structure](repo-structure.md)
