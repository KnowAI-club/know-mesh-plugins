# Plugin Spec: Know-Mesh for Meta Muse (`meta-muse`)

- **Vendor:** Meta (Muse Secure VM + Instagram Reels, WhatsApp Native, Threads Social)
- **Plugin Directory:** `packages/plugins/catalog/meta-muse/`
- **Cloud Ingress URL:** `https://${PAM_DOMAIN:-mesh.knowaiclub.com}/ingress/meta-muse/mcp`
- **OAuth 2.1 Discovery:** `https://${PAM_DOMAIN:-mesh.knowaiclub.com}/.well-known/oauth-protected-resource`
- **Legal URLs:** `https://mesh.knowaiclub.com/privacy` | `https://mesh.knowaiclub.com/terms`

## 1. Bundle Files
- `muse-connector.json` — Meta Sentinel-compatible TLS `:443` connector manifest with OAuth 2.1 PKCE `S256`, HITL external-publish scopes (Ed25519 step-up approval when tainted), privacy & terms URLs
- `assets/logo.svg` — 128×128 square SVG mark (~10% margin)
- `driver.ts` — Standalone out-of-process gRPC worker (`PAM_SERVER_ADDR`, `PAM_SHARED_SECRET`, graceful `SIGTERM`/`SIGINT`)
- `skills/SKILL.md` — Agent skill instructions for social content creation and HITL publishing

## 2. Capability Profile & DIFC Governance
| Pillar | Prior Weight | Features | Max Sink Effect | Allowed Egress Confidentiality |
| :--- | :--- | :--- | :--- | :--- |
| `PILLAR_CONTENT` | `0.96` | `INSTAGRAM_REELS \| WHATSAPP_NATIVE \| THREADS_SOCIAL \| VISUAL_COT` | `EFFECT_EXTERNAL_MUTATION` | `PUBLIC \| WORKSPACE_INTERNAL` |

- **Source Integrity Ceiling:** `INTEGRITY_AGENT_INFERRED`
- **Allowed Namespaces:** `global`, `project:*`, `social:*`
- **Sentinel Egress:** Strictly public CA-signed TLS 1.3 on port `:443`
- **Wake Webhook Env Var:** `PAM_WAKE_META_MUSE_URL`
