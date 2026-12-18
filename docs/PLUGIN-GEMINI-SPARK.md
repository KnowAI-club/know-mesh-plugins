# Plugin Spec: Know-Mesh for Gemini Spark (`gemini-spark`)

- **Vendor:** Google (Gemini Spark / Tasks in Gemini + Google Workspace + Gemini CLI)
- **Plugin Directory:** `packages/plugins/catalog/gemini-spark/`
- **Cloud Ingress URL:** `https://${PAM_DOMAIN:-mesh.knowaiclub.com}/ingress/gemini-spark/mcp`
- **OAuth 2.1 Discovery:** `https://${PAM_DOMAIN:-mesh.knowaiclub.com}/.well-known/oauth-protected-resource`

## 1. Bundle Files
- `plugin.json` — Strict Gemini Extension Marketplace schema (`name`, `displayName`, `version`, `description`, `logo`, 3 `suggestedPrompts`, `author`, `homepage`, `repository`)
- `gemini-extension.json` — Gemini CLI extension manifest referencing `GEMINI.md`
- `mcp_config.json` — Streamable HTTP MCP `2025-03-26` + OAuth 2.1 connector config
- `commands/pam.toml` — Custom `/pam` Gemini CLI slash command
- `workspace-bridge.ts` — `GeminiWorkspaceBridge` helper syncing Google Workspace telemetry at `INTEGRITY_TRUSTED_CONNECTOR`
- `assets/logo.svg` — 128×128 square SVG mark (~10% margin)
- `driver.ts` — Standalone out-of-process gRPC worker (`PAM_SERVER_ADDR`, `PAM_SHARED_SECRET`, graceful `SIGTERM`/`SIGINT`)
- `GEMINI.md` — Workspace context instructions

## 2. Capability Profile & DIFC Governance
| Pillar | Prior Weight | Features | Max Sink Effect | Allowed Egress Confidentiality |
| :--- | :--- | :--- | :--- | :--- |
| `PILLAR_TASKS` | `0.96` | `GOOGLE_WORKSPACE` | `EFFECT_EXTERNAL_MUTATION` | `WORKSPACE_INTERNAL \| USER_PRIVATE` |
| `PILLAR_RESEARCH` | `0.83` | `GOOGLE_WORKSPACE` | `EFFECT_READ_ONLY` | `WORKSPACE_INTERNAL` |

- **Source Integrity Ceiling:** `INTEGRITY_TRUSTED_CONNECTOR`
- **Allowed Namespaces:** `global`, `project:*`, `workspace:*`
- **Wake Webhook Env Var:** `PAM_WAKE_GEMINI_SPARK_URL`
