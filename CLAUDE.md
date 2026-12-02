Read and strictly follow `AGENTS.md` and `HANDOFF.md` before and after every edit. For Radar Agent workshop tasks, follow `workshop-radar/CLAUDE.md`.

## Smart Delegation Policy

- **You (Claude) are the Lead Architect & Coordinator.** Keep complex architecture, core AI agent reasoning/prompt logic, tricky debugging, integration, and final code review/merging for yourself.
- **Automatically delegate** routine or parallel tasks via Orca orchestration without waiting for me to specify which agent:
  - Delegate backend boilerplate, REST endpoints, data schemas, sample datasets, and unit tests to a **Codex worker**.
  - Delegate frontend UI components, styling, and dashboard layouts (using the `ui-ux-pro-max` skill) to an **Antigravity worker**.
- Always respect **nested worker depth = 1**, wait for workers to finish, merge their changes into `master`, verify they updated `HANDOFF.md`, and run a quick sanity check.
