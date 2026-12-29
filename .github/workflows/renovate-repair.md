---
name: renovate-repair
description: Repair red Renovate pull requests
on:
  bots: ["renovate[bot]", "renovate-repair[bot]"]
  workflow_run:
    workflows: ["build-publish"]
    types: [completed]
    branches: ["renovate/**"]
if: ${{ github.event.workflow_run.conclusion == 'failure' }}
concurrency:
  group: "gh-aw-${{ github.workflow }}-${{ github.event.workflow_run.head_branch || github.run_id }}-${{ github.event.workflow_run.conclusion }}"
  cancel-in-progress: true
permissions:
  contents: read
  issues: read
  pull-requests: read
  actions: read
timeout-minutes: 30
max-ai-credits: 600
engine:
  id: claude
  model-catalog: false
  env:
    ANTHROPIC_BASE_URL: https://router.eu.requesty.ai
network:
  allowed:
    - java
    - node
tools:
  bash:
    - "mvn:*"
    - "npm:*"
    - "node:*"
skills:
  - jonashackt/renovate-repair/skills/dependency-upgrade-repair@v0.1
imports:
  - uses: jonashackt/renovate-repair/shared/renovate-repair.md@v0.1
    with:
      stack: maven,npm
      migrations: majors
      build_cmd: mvn package --batch-mode --no-transfer-progress && npm --prefix deployment install && npm --prefix deployment run typecheck
      app_description: a Spring Boot Maven application with a TypeScript Pulumi deployment in deployment/
      protected_excludes: ["/pom.xml", "/deployment/package.json", "/deployment/package-lock.json"]
---

# Renovate repair

Repair the failing Renovate pull request as described in the imported instructions.
