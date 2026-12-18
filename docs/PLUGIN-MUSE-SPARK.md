# Plugin Spec: Know-Mesh for Muse Spark (`muse-spark`)

- **Vendor:** Meta (Muse Spark — Visual Chain-of-Thought + Creative Coding)
- **Plugin Directory:** `packages/plugins/catalog/muse-spark/`
- **Cloud Ingress URL:** `https://${PAM_DOMAIN:-mesh.knowaiclub.com}/ingress/muse-spark/mcp`
- **OAuth 2.1 Discovery:** `https://${PAM_DOMAIN:-mesh.knowaiclub.com}/.well-known/oauth-protected-resource`

## 1. Bundle Files
- `plugin.json` — Marketplace metadata (`name`, `displayName`, `logo`, `privacyUrl`, `termsUrl`, `settingsFile`)
- `settings.json` — Streamable HTTP MCP `2025-03-26` + OAuth 2.1 endpoint configuration
- `assets/logo.svg` — 128×128 square SVG mark (~10% margin)
- `driver.ts` — Standalone out-of-process gRPC worker (`PAM_SERVER_ADDR`, `PAM_SHARED_SECRET`, graceful `SIGTERM`/`SIGINT`)
- `skills/SKILL.md` — Agent skill instructions for Visual CoT & creative coding handoffs

## 2. Capability Profile & DIFC Governance
| Pillar | Prior Weight | Features | Max Sink Effect | Allowed Egress Confidentiality |
| :--- | :--- | :--- | :--- | :--- |
| `PILLAR_CONTENT` | `0.91` | `VISUAL_COT` | `EFFECT_MEMORY_WRITE` | `PUBLIC \| WORKSPACE_INTERNAL` |
| `PILLAR_CODING` | `0.86` | `GIT_PR_CODE` | `EFFECT_MEMORY_WRITE` | `WORKSPACE_INTERNAL` |

- **Source Integrity Ceiling:** `INTEGRITY_AGENT_INFERRED`
- **Allowed Namespaces:** `global`, `project:*`, `social:*`
- **Wake Webhook Env Var:** `PAM_WAKE_MUSE_SPARK_URL`
