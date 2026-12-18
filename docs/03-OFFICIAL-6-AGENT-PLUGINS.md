# Component 03: Official 24/7 Personal Agent Plugin Catalog (All 6 Agents)

- **Registry:** `packages/plugins/src/catalog.ts` (`OFFICIAL_PLUGIN_CATALOG`, `createOfficialPluginDriver`)
- **Native Bundles:** `packages/plugins/catalog/<plugin_id>/`
- **24/7 Cloud Role:** Each agent installs its native vendor plugin bundle pointing at `https://${PAM_DOMAIN}/ingress/<plugin_id>/mcp` (terminated on the 24/7 cloud server over public CA TLS `:443`, passing Meta Sentinel and all vendor egress proxies). Zero personal computer required.

---

## Complete Capability, Security & Ingress Matrix

| Plugin ID | Vendor | Primary Pillars & Weights | Feature Bitmask | DIFC Source Integrity Ceiling | Allowed Memory Namespaces | 24/7 Cloud Ingress Endpoint |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `claude-duet` | Anthropic | `CODING` (`0.97`), `MEMORY` (`0.92`), `RESEARCH` (`0.88`) | `GIT_PR_CODE \| SANDBOX_SHELL \| WEB_BROWSER_VM \| MEMORY_GRAPH` | `INTEGRITY_AGENT_INFERRED` | `global`, `project:*`, `repo:*` | `/ingress/claude-duet/mcp` |
| `chatgpt-dots` | OpenAI | `RESEARCH` (`0.91`), `TASKS` (`0.85`), `CONTENT` (`0.80`) | `WEB_BROWSER_VM` | `INTEGRITY_AGENT_INFERRED` | `global`, `project:*` | `/ingress/chatgpt-dots/mcp` |
| `gemini-spark` | Google | `TASKS` (`0.96`), `RESEARCH` (`0.83`) | `GOOGLE_WORKSPACE` | `INTEGRITY_TRUSTED_CONNECTOR` | `global`, `project:*`, `workspace:*` | `/ingress/gemini-spark/mcp` |
| `grok-bot` | xAI | `RESEARCH` (`0.96`), `TASKS` (`0.74`) | `X_REALTIME \| WEB_BROWSER_VM` | **`INTEGRITY_UNTRUSTED_EXTERNAL`** | `global`, `project:*` | `/ingress/grok-bot/mcp` |
| `meta-muse` | Meta | `CONTENT` (`0.96`) | `INSTAGRAM_REELS \| WHATSAPP_NATIVE \| THREADS_SOCIAL \| VISUAL_COT` | `INTEGRITY_AGENT_INFERRED` | `global`, `project:*`, `social:*` | `/ingress/meta-muse/mcp` |
| `muse-spark` | Meta | `CONTENT` (`0.91`), `CODING` (`0.86`) | `VISUAL_COT \| GIT_PR_CODE` | `INTEGRITY_AGENT_INFERRED` | `global`, `project:*`, `social:*` | `/ingress/muse-spark/mcp` |

---

## Why `grok-bot` Has `INTEGRITY_UNTRUSTED_EXTERNAL` Ceiling
Because `grok-bot` continuously ingests untrusted public X posts and live webpages, clamping its source ceiling to `INTEGRITY_UNTRUSTED_EXTERNAL (0)` guarantees that even if an attacker embeds an indirect prompt injection inside a viral X post, any fact `grok-bot` writes is quarantined as `PROPOSED` (never active `TIER_CANONICAL`) and any downstream `claude-duet` or `meta-muse` turn reading it is automatically tainted—requiring cryptographic Ed25519 human step-up approval before any shell execution or external publication.
