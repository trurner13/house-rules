---
paths:
  - "**/*.tf"
  - "**/*.tfvars"
  - "**/*.zone"
  - "**/dns/**"
  - "**/infra/**"
  - "**/infrastructure/**"
  - "**/terraform/**"
  - "**/deploy/**"
  - "**/deployment/**"
  - "**/k8s/**"
  - "**/helm/**"
  - "**/Dockerfile"
  - "**/docker-compose*.yml"
  - "**/runbooks/**"
  - "**/*runbook*"
  - "**/ops/**"
---

# Guardrails: infrastructure and production

> Part of the adopted rules ([RULES.md](../RULES.md)), split out because it matters only when infrastructure code, deploy files and runbooks
> are touched: the `paths:` above make Claude Code load it then, not at every launch.

- **Production context is a first-class, queryable artifact** (for repos running real services): service map, config, past incidents, and log destinations available for agents to query — not tribal knowledge. → [jourdan](../../knowledge/ways-of-working/jourdan-pipelines-to-prompts.md)
