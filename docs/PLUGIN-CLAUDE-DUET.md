# Plugin Spec: Know-Mesh for Claude Duet (`claude-duet`)

- **Vendor:** Anthropic (Claude Duet 24/7 Cloud VM + Claude Code)
- **Plugin Directory:** `packages/plugins/catalog/claude-duet/`
- **Marketplace Entry:** `packages/plugins/.claude-plugin/marketplace.json` (`know-mesh-claude-duet`)
- **Cloud Ingress URL:** `https://${PAM_DOMAIN:-mesh.knowaiclub.com}/ingress/claude-duet/mcp`
- **OAuth 2.1 Discovery:** `https://${PAM_DOMAIN:-mesh.knowaiclub.com}/.well-known/oauth-protected-resource`

## 1. Bundle Files
- `.claude-plugin/plugin.json` — Official Claude Plugin Marketplace manifest (`logo`, `author`, `repository`, `mcpServers`, `skills`, `hooks`)
- `.mcp.json` — Streamable HTTP MCP `2025-03-26` + OAuth 2.1 endpoint definition
- `assets/logo.svg` — 128×128 square SVG mark (~10% margin)
- `driver.ts` — Standalone out-of-process gRPC worker (`PAM_SERVER_ADDR`, `PAM_SHARED_SECRET`, graceful `SIGTERM`/`SIGINT`)
- `hooks/hooks.json` — Claude lifecycle hook triggers
- `skills/SKILL.md` — Agent skill instructions for Know-Mesh delegation & memory tools

## 2. Capability Profile & DIFC Governance
| Pillar | Prior Weight | Features | Max Sink Effect | Allowed Egress Confidentiality |
| :--- | :--- | :--- | :--- | :--- |
| `PILLAR_CODING` | `0.97` | `GIT_PR_CODE \| SANDBOX_SHELL \| WEB_BROWSER_VM` | `EFFECT_PRIVILEGED_EXEC` | `WORKSPACE_INTERNAL \| USER_PRIVATE \| SENSITIVE_LOCAL` |
| `PILLAR_MEMORY` | `0.92` | `MEMORY_GRAPH` | `EFFECT_MEMORY_WRITE` | `WORKSPACE_INTERNAL \| USER_PRIVATE` |
| `PILLAR_RESEARCH` | `0.88` | `WEB_BROWSER_VM` | `EFFECT_READ_ONLY` | `WORKSPACE_INTERNAL` |

- **Source Integrity Ceiling:** `INTEGRITY_AGENT_INFERRED`
- **Allowed Namespaces:** `global`, `project:*`, `repo:*`
- **Wake Webhook Env Var:** `PAM_WAKE_CLAUDE_DUET_URL`

## 3. Authentication
Supports per-agent scoped token (`derivePluginIngressToken(masterToken, 'claude-duet')`), master token, or OAuth 2.1 PKCE `S256` tokens minted via `/ingress/oauth/authorize?plugin_id=claude-duet`.
