---
paths:
  - ".github/workflows/**"
  - "**/.github/workflows/**"
  - "**/.github/actions/**"
  - "**/.gitlab-ci.yml"
  - "**/azure-pipelines*.yml"
  - "**/cloudbuild*.yaml"
  - "**/cloudbuild*.yml"
  - "**/Jenkinsfile"
  - "**/.circleci/**"
  - "**/.buildkite/**"
---

# Guardrails: CI and scheduled agent jobs

> Part of the adopted rules ([RULES.md](../RULES.md)), split out because it matters only when CI workflows and scheduled agent jobs
> are touched: the `paths:` above make Claude Code load it then, not at every launch.

- **Continuous AI — a third pillar beside CI/CD.** Run recurring agent jobs (triage, maintenance, fault analysis, accessibility/perf walkthroughs, docs) on a schedule or trigger. Each runs read-only + sandboxed with a security architecture, emits to a narrow safe channel (one issue / one PR, never auto-applied), and never merges itself. Vendors now offer the opposite — merge/approve outputs (GitHub Agentic Workflows) and routines that run with every connector writable and no approval prompt: never enable the former, and a routine meets this rule only with its connectors stripped to what the job reads and branch protection on `main`. Better rails = faster throughput. → [syme](../../knowledge/ways-of-working/syme-continuous-ai.md)
