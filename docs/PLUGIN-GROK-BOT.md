# Plugin Spec: Know-Mesh for Grok Bot (`grok-bot`)

- **Vendor:** xAI (Grok Bot 24/7 Cloud VM + Live X Firehose)
- **Plugin Directory:** `packages/plugins/catalog/grok-bot/`
- **Cloud Ingress URL:** `https://${PAM_DOMAIN:-mesh.knowaiclub.com}/ingress/grok-bot/mcp`
- **OAuth 2.1 Discovery:** `https://${PAM_DOMAIN:-mesh.knowaiclub.com}/.well-known/oauth-protected-resource`

## 1. Bundle Files
- `grok-plugin.json` — xAI Grok Plug manifest with Streamable MCP `2025-03-26`, OAuth 2.1 endpoints, and DIFC security declaration
- `grok-bot-template.json` — Pre-wired 24/7 Grok Bot deployment template with system prompt and `PAM_WAKE_GROK_BOT_URL` webhook metadata
- `assets/logo.svg` — 128×128 square SVG mark (~10% margin)
- `driver.ts` — Standalone out-of-process gRPC worker (`PAM_SERVER_ADDR`, `PAM_SHARED_SECRET`, graceful `SIGTERM`/`SIGINT`)
- `skills/SKILL.md` — Agent skill instructions for safe live-research handoffs

## 2. Capability Profile & DIFC Governance
| Pillar | Prior Weight | Features | Max Sink Effect | Allowed Egress Confidentiality |
| :--- | :--- | :--- | :--- | :--- |
| `PILLAR_RESEARCH` | `0.96` | `X_REALTIME \| WEB_BROWSER_VM` | `EFFECT_READ_ONLY` | `PUBLIC \| WORKSPACE_INTERNAL` |
| `PILLAR_TASKS` | `0.74` | `WEB_BROWSER_VM` | `EFFECT_READ_ONLY` | `PUBLIC` |

- **Source Integrity Ceiling:** `INTEGRITY_UNTRUSTED_EXTERNAL` (hard-clamped to quarantine indirect prompt injections from X/web streams as `PROPOSED` memory records)
- **Allowed Namespaces:** `global`, `project:*`
- **Wake Webhook Env Var:** `PAM_WAKE_GROK_BOT_URL`
