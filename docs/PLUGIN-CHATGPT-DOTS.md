# Plugin Spec: Know-Mesh for ChatGPT Dots (`chatgpt-dots`)

- **Vendor:** OpenAI (ChatGPT & OpenAI Dots 24/7 Cloud VM)
- **Plugin Directory:** `packages/plugins/catalog/chatgpt-dots/`
- **Cloud Ingress URL:** `https://${PAM_DOMAIN:-mesh.knowaiclub.com}/ingress/chatgpt-dots/mcp`
- **OAuth 2.1 Discovery:** `https://${PAM_DOMAIN:-mesh.knowaiclub.com}/.well-known/oauth-protected-resource`
- **Legal URLs:** `https://mesh.knowaiclub.com/privacy` | `https://mesh.knowaiclub.com/terms`

## 1. Bundle Files
- `plugin.json` — OpenAI Marketplace connector manifest with `com.openai` metadata, OAuth 2.1 PKCE URLs, privacy/terms URLs, and Streamable MCP `2025-03-26` endpoint
- `assets/logo.svg` — 128×128 square SVG mark (~10% margin)
- `driver.ts` — Standalone out-of-process gRPC worker (`PAM_SERVER_ADDR`, `PAM_SHARED_SECRET`, graceful `SIGTERM`/`SIGINT`)
- `skills/SKILL.md` — Agent skill instructions for Know-Mesh delegation & memory tools

## 2. Capability Profile & DIFC Governance
| Pillar | Prior Weight | Features | Max Sink Effect | Allowed Egress Confidentiality |
| :--- | :--- | :--- | :--- | :--- |
| `PILLAR_RESEARCH` | `0.91` | `WEB_BROWSER_VM` | `EFFECT_READ_ONLY` | `WORKSPACE_INTERNAL` |
| `PILLAR_TASKS` | `0.85` | `WEB_BROWSER_VM` | `EFFECT_EXTERNAL_MUTATION` | `WORKSPACE_INTERNAL` |
| `PILLAR_CONTENT` | `0.80` | `NONE` | `EFFECT_MEMORY_WRITE` | `PUBLIC \| WORKSPACE_INTERNAL` |

- **Source Integrity Ceiling:** `INTEGRITY_AGENT_INFERRED`
- **Allowed Namespaces:** `global`, `project:*`
- **Wake Webhook Env Var:** `PAM_WAKE_CHATGPT_DOTS_URL`

## 3. Authentication
Configured for RFC 9728 / RFC 7591 dynamic OAuth 2.1 registration with PKCE `S256` and 30-day refresh tokens, plus per-agent scoped token fallback (`derivePluginIngressToken(masterToken, 'chatgpt-dots')`).
