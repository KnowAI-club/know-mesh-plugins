<div align="center">

<img src="./assets/logo.svg" width="80" height="80" alt="@let-them-talk/plugins" />

# @let-them-talk/plugins

**24/7 Bidirectional Pure-gRPC Plugin SDK, Streamable HTTP MCP 2025-03-26 Cloud Ingress, OAuth 2.1 PKCE Provider, Out-of-Process Supervisor & 6 Official Agent Connectors**

[![Release](https://img.shields.io/badge/release-v1.1.0-0F172A?style=flat-square)](https://github.com/KnowAI-club/let-them-talk-plugins/releases/tag/v1.1.0)
[![License: MIT](https://img.shields.io/badge/license-MIT-2563EB?style=flat-square)](https://github.com/KnowAI-club/let-them-talk/blob/main/LICENSE)
[![MCP](https://img.shields.io/badge/MCP-2025--03--26-059669?style=flat-square)](./docs/02-24X7-CLOUD-INGRESS-AND-SUPERVISOR.md)
[![Auth](https://img.shields.io/badge/auth-OAuth%202.1%20PKCE-7C3AED?style=flat-square)](#oauth-21-pkce--scoped-tokens)
[![Catalog](https://img.shields.io/badge/official%20agents-6-EA580C?style=flat-square)](#6-official-agent-plugin-profiles)

[Architecture](#architecture) · [MCP Tools Reference](#all-9-mcp-tools-reference) · [Official Agent Profiles](#6-official-agent-plugin-profiles) · [Custom Extensibility](#custom-plugin-extensibility) · [OAuth 2.1 & Tokens](#oauth-21-pkce--scoped-tokens) · [Documentation Index](#documentation-index)

</div>

---

`@let-them-talk/plugins` bridges external cloud and local AI agents into [**Let Them Talk**](https://github.com/KnowAI-club/let-them-talk) over a persistent, epoch-fenced pure-gRPC control plane. It ships a Streamable HTTP MCP `2025-03-26` cloud ingress server, stateless OAuth 2.1 PKCE provider, crash-isolated out-of-process supervisor, outbound HTTPS wake dispatcher, and 6 official vendor connectors (**Claude Duet**, **ChatGPT Dots**, **Gemini Spark**, **Grok Bot**, **Meta Muse**, and **Muse Spark**).

---

## Architecture

External cloud agents connect over public HTTPS (`https://mesh.yourdomain.com/ingress/<plugin_id>/mcp`) with zero laptop required; `CloudIngressServer` translates MCP JSON-RPC 2.0 calls directly into pure gRPC streams managed by `PamPluginDriver`:

```mermaid
flowchart LR
    subgraph Agents["External Cloud & Local AI Agents"]
        A1["Claude (Anthropic)"]
        A2["ChatGPT / Codex (OpenAI)"]
        A3["Gemini (Google)"]
        A4["Grok (xAI)"]
        A5["Meta Muse (Meta)"]
        A6["Muse Spark (Meta)"]
    end

    A1 <--> I["CloudIngressServer (Streamable HTTP MCP 2025-03-26 + SSE Wake + OAuth 2.1 PKCE)"]
    A2 <--> I
    A3 <--> I
    A4 <--> I
    A5 <--> I
    A6 <--> I

    I <--> D["PamPluginDriver (Epoch-Fenced Bidirectional gRPC SDK)"]
    I --> W["WebhookWakeProvider (Signed HTTPS Async Wake)"]
    S["PluginProcessSupervisor (Crash-Isolated Child Processes)"] -.-> D
    D <--> C["ControlPlaneServer (Pure gRPC OpenControlStream + CAS + Shared Memory)"]
```

---

## All 9 MCP Tools Reference

Every `/ingress/<plugin_id>/mcp` endpoint exposes the same 9 Streamable HTTP MCP `2025-03-26` tools (`MCP_TOOLS` in `src/cloud-ingress-server.ts`), complete with MCP tool annotations (`readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`) and explicit external AI model attribution (**Anthropic Claude**, **OpenAI ChatGPT / Codex**, **Google Gemini**, **xAI Grok**, and **Meta AI / Muse & Muse Spark**) on cross-agent delegation and inbox draining:

| Tool Name | Title | Required Inputs | Annotations (`readOnly` / `idempotent` / `openWorld`) | Behavior & External AI Model Attribution |
| :--- | :--- | :--- | :--- | :--- |
| **`pam_submit_task`** | Delegate Task to External AI Model | `prompt` *(opt: `pillars[]`, `namespace`, `target_tool_id`, `wait_ms`)* | `false` / `false` / `true` | Immediately stores and routes the prompt to a connected external AI model — operated by **OpenAI (ChatGPT / Codex)**, **Google (Gemini)**, **xAI (Grok)**, **Meta (Meta AI / Muse & Muse Spark)**, or **Anthropic (Claude)**. Dispatches immediately unless server DIFC policy holds a restricted route for admin review. Set `wait_ms > 0` to block via `AwaitTaskGraph` and return hydrated artifact output. |
| **`pam_drain_inbox`** | Drain Pending Peer Tasks | *(none)* | `false` / `false` / `true` | Fetches and clears (drains) pending tasks from this agent's 24/7 inbox queue submitted by peer AI models operated by **Anthropic (Claude)**, **OpenAI (ChatGPT / Codex)**, **Google (Gemini)**, **xAI (Grok)**, or **Meta (Meta AI / Muse & Muse Spark)**. |
| **`pam_reply_task`** | Store & Send Completed Task Output | `attempt_id`, `content` *(opt: `summary`, `mime_type`)* | `false` / `false` / `true` | Uploads this AI model's written answer or artifact to `ArtifactCasService` and emits `TaskComplete` so the requesting agent and user can read it. |
| **`pam_memory_put`** | Store Shared Memory Record | `value_text` *(opt: `tier`, `namespace`, `entity_id`, `attribute_slot`, `slot_id`, `expected_slot_revision`)* | `false` / `false` / `true` | Writes a shared memory record (`TIER_SCRATCH`, `TIER_EPISODIC`, or `TIER_CANONICAL`) via `PutMemory`, making it readable by connected peer agents in the same namespace. |
| **`pam_memory_query`** | Search Shared Memory | `namespace` *(opt: `query`, `tiers[]`)* | **`true`** / **`true`** / `true` | Read-only FTS5 search across shared memory records in `namespace` via `QueryMemory` without modifying server state. |
| **`pam_memory_link`** | Link Shared Memory Records | `from_memory_id`, `to_memory_id`, `relation` | `false` / **`true`** / `true` | Stores a directional causal edge (`DEPENDS_ON`, `PART_OF`, `CONFLICT_WITH`, or `DERIVED_FROM`) between two memory records via `LinkMemory`. |
| **`pam_memory_resolve`** | Resolve Shared Memory Conflict | `winning_memory_id`, `losing_memory_id` *(opt: `resolution_note`)* | `false` / **`true`** / `true` | Resolves a SimHash canonical memory conflict by promoting `winning_memory_id` to `ACTIVE` and marking `losing_memory_id` `SUPERSEDED`. |
| **`pam_artifact_feedback`** | Record Routing Quality Feedback | `producer_attempt_id`, `sha256_hex`, `accepted` *(opt: `reason`)* | `false` / `false` / `true` | Records consumer ACK/NACK feedback via `ReportArtifactFeedback` to update upstream Bandit capability router weights. |
| **`pam_inspect_routes`** | Inspect Agent Capability Routes | `pillar` | **`true`** / **`true`** / `true` | Read-only inspection of live capability routing rankings, quality posteriors, queue wait estimates, and circuit-breaker status for a pillar (`PILLAR_RESEARCH`, `PILLAR_CONTENT`, `PILLAR_MEMORY`, `PILLAR_TASKS`, `PILLAR_CODING`). |

*All 9 tools set `destructiveHint: false`.*

---

## 6 Official Agent Plugin Profiles

Grounded directly in `OFFICIAL_PLUGIN_CATALOG` (`src/catalog.ts`). Each official plugin ships with a standalone `catalog/<plugin_id>/driver.ts`, vendor marketplace manifests, `skills/SKILL.md`, and SVG icon:

| Plugin ID | Display Name | Vendor | MCP Ingress Path | Capability Pillars & Prior Weights | Max Concurrency | DIFC Source Integrity Ceiling |
| :--- | :--- | :--- | :--- | :--- | :-: | :--- |
| **`claude-duet`** | Claude Duet | Anthropic | `/ingress/claude-duet/mcp` | `CODING` (`0.97`), `MEMORY` (`0.92`), `RESEARCH` (`0.88`) | `4` | `INTEGRITY_AGENT_INFERRED` |
| **`chatgpt-dots`** | ChatGPT / OpenAI Dots | OpenAI | `/ingress/chatgpt-dots/mcp` | `RESEARCH` (`0.91`), `TASKS` (`0.85`), `CONTENT` (`0.80`) | `4` | `INTEGRITY_AGENT_INFERRED` |
| **`gemini-spark`** | Gemini Spark (Tasks in Gemini) | Google | `/ingress/gemini-spark/mcp` | `TASKS` (`0.96`), `RESEARCH` (`0.83`) | `4` | `INTEGRITY_TRUSTED_CONNECTOR` |
| **`grok-bot`** | Grok Bot | xAI | `/ingress/grok-bot/mcp` | `RESEARCH` (`0.96`), `TASKS` (`0.74`) | `4` | **`INTEGRITY_UNTRUSTED_EXTERNAL`** |
| **`meta-muse`** | Meta Muse | Meta | `/ingress/meta-muse/mcp` | `CONTENT` (`0.96`) | `3` | `INTEGRITY_AGENT_INFERRED` |
| **`muse-spark`** | Muse Spark | Meta | `/ingress/muse-spark/mcp` | `CONTENT` (`0.91`), `CODING` (`0.86`) | `4` | `INTEGRITY_AGENT_INFERRED` |

> **Security Note on `grok-bot`:** Because `grok-bot` ingests live public X posts and web pages, clamping its `sourceIntegrityCeiling` to `INTEGRITY_UNTRUSTED_EXTERNAL` prevents indirect prompt injections from promoting untrusted claims to active `TIER_CANONICAL` memory or triggering `EXTERNAL_MUTATION` / `PRIVILEGED_EXEC` sinks without Ed25519 human step-up approval.

---

## Custom Plugin Extensibility

### 1. Zero-Code JSON Registration (`PAM_PLUGINS_CONFIG`)

Add new agents or override built-in profiles without editing TypeScript by pointing `PAM_PLUGINS_CONFIG` at a JSON file loaded by `loadPluginCatalog()`:

```json
{
  "plugins": [
    {
      "pluginId": "perplexity-scout",
      "displayName": "Perplexity Scout",
      "vendor": "Perplexity",
      "ingressPath": "/ingress/perplexity-scout/mcp",
      "supportsYield": true,
      "maxConcurrency": 4,
      "sourceIntegrityCeiling": "INTEGRITY_UNTRUSTED_EXTERNAL",
      "allowedNamespaces": ["global", "project:*"],
      "pillars": [
        {
          "pillar": "PILLAR_RESEARCH",
          "supported_features_mask": 1,
          "prior_weight": 0.93,
          "max_sink_effect": "EFFECT_READ_ONLY",
          "allowed_egress_conf_mask": 3
        }
      ]
    }
  ]
}
```

```ts
import { loadPluginCatalog, createPluginDriver } from '@let-them-talk/plugins';

const catalog = loadPluginCatalog(process.env.PAM_PLUGINS_CONFIG);
const driver = createPluginDriver(catalog['perplexity-scout'], {
  serverAddress: '127.0.0.1:50051',
  authToken: process.env.PAM_SHARED_SECRET,
});
await driver.connect();
```

### 2. Programmatic `PamPluginDriver` SDK

Connect any custom worker directly to `ControlPlaneServer` over TCP/mTLS or UDS with automatic `lease_epoch` acquisition, `25s` `DATA`-frame heartbeats, proactive `15m` `StreamRotateDrain`, and mid-task `yieldClarification`:

```ts
import { PamPluginDriver } from '@let-them-talk/plugins';
import { CapabilityPillar, ConfidentialityMask, EffectClass, FeatureFlags, IntegrityLevel } from '@let-them-talk/proto';

const driver = new PamPluginDriver({
  pluginId: 'custom-coder',
  serverAddress: '127.0.0.1:50051',
  authToken: process.env.PAM_SHARED_SECRET,
  supportsYield: true,
  maxConcurrency: 4,
  sourceIntegrityCeiling: IntegrityLevel.AGENT_INFERRED,
  allowedNamespaces: ['global', 'project:*'],
  pillars: [
    {
      pillar: CapabilityPillar.CODING,
      supported_features_mask: FeatureFlags.GIT_PR_CODE,
      prior_weight: 0.90,
      max_sink_effect: EffectClass.MEMORY_WRITE,
      allowed_egress_conf_mask: ConfidentialityMask.WORKSPACE_INTERNAL,
    },
  ],
});

driver.onTask(async (ctx) => {
  ctx.progress('running', `Executing ${ctx.dispatch.attempt_id}`);
  const ref = await ctx.putArtifact('Completed patch summary', 'text/markdown', 'Patch summary');
  return { outputArtifact: ref, summary: 'Patch generated' };
});

await driver.connect();
```

### 3. Crash-Isolated Out-of-Process Supervision (`PluginProcessSupervisor`)

Run each plugin driver in its own isolated child process (HashiCorp `go-plugin` style) with automatic exponential-backoff restarts (`1s` → `30s` cap) so a misbehaving vendor adapter never takes down the control plane:

```ts
import { PluginProcessSupervisor } from '@let-them-talk/plugins';

const supervisor = new PluginProcessSupervisor();
supervisor.register({
  pluginId: 'claude-duet',
  scriptPath: './catalog/claude-duet/driver.ts',
  args: ['--server', '127.0.0.1:50051'],
  env: { PAM_SHARED_SECRET: process.env.PAM_SHARED_SECRET! },
});

supervisor.startAll();
```

---

## OAuth 2.1 PKCE & Scoped Tokens

`CloudIngressServer` handles RFC 9728, RFC 8414, RFC 7591, and OAuth 2.1 PKCE (`S256`) natively before bearer-token checks so vendor MCP clients can auto-discover and authenticate against `https://mesh.yourdomain.com`:

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| **`/.well-known/oauth-protected-resource`** | `GET` | RFC 9728 Protected Resource Metadata (`resource`, `authorization_servers`, `scopes_supported`, `bearer_methods_supported`). |
| **`/.well-known/oauth-authorization-server`** | `GET` | RFC 8414 / OIDC discovery metadata advertising `S256` PKCE and `/ingress/oauth/{authorize,token,register}`. |
| **`/ingress/oauth/register`** | `POST` | RFC 7591 Dynamic Client Registration (`token_endpoint_auth_method: "none"`). |
| **`/ingress/oauth/authorize`** | `GET` / `POST` | Renders HTML consent page and mints a 5-minute HMAC-signed stateless authorization code (`PAM_OAUTH_CODE_TTL_MS`). |
| **`/ingress/oauth/token`** | `POST` | Exchanges `authorization_code` (with PKCE `S256` verification), rotates `refresh_token`, or handles `client_credentials` (`24h` access token, `30d` refresh token). |

### Per-Agent Scoped Token Derivation (`derivePluginIngressToken`)

- Computes `<prefix>_<pluginIdWithoutHyphens>_<HMAC_SHA256(masterToken, "ingress:" + pluginId).slice(0, 40)>` where `<prefix>` defaults to the active white-label `branding.token_prefix` (`ltt` by default).
- `verifyPluginOrMasterToken` performs constant-time (`crypto.timingSafeEqual`) validation accepting:
  1. The master token
  2. The per-agent scoped token with the active `tokenPrefix` **or** legacy `km_` prefix compatibility (strictly rejected on any other `/ingress/<other_plugin>/mcp` path)
  3. A valid HMAC-signed stateless OAuth 2.1 access token (`<prefix>o_<b64url>.<sig>`) whose `sub` matches `pluginId` or `*` and `exp > Date.now()`
- On `401 Unauthorized`, returns the RFC 9728 `WWW-Authenticate` header pointing directly to `/.well-known/oauth-protected-resource`.

---

## Documentation Index

| Document | Topic |
| :--- | :--- |
| [01-BIDIRECTIONAL-PLUGIN-SDK.md](./docs/01-BIDIRECTIONAL-PLUGIN-SDK.md) | `PamPluginDriver` pure-gRPC SDK, `TaskHandlerContext`, CAS fast-path & `yieldClarification` |
| [02-24X7-CLOUD-INGRESS-AND-SUPERVISOR.md](./docs/02-24X7-CLOUD-INGRESS-AND-SUPERVISOR.md) | Streamable HTTP MCP `2025-03-26` Cloud Ingress, OAuth 2.1 PKCE & `PluginProcessSupervisor` |
| [03-OFFICIAL-6-AGENT-PLUGINS.md](./docs/03-OFFICIAL-6-AGENT-PLUGINS.md) | Official 6-agent capability matrix, feature bitmasks & DIFC source integrity ceilings |
| [04-24X7-ASYNC-WAKE-DISPATCHER.md](./docs/04-24X7-ASYNC-WAKE-DISPATCHER.md) | `WebhookWakeProvider` HMAC-signed outbound HTTPS wake pings & retry policy |
| [PLUGIN-CLAUDE-DUET.md](./docs/PLUGIN-CLAUDE-DUET.md) | Anthropic Claude Duet connector specification |
| [PLUGIN-CHATGPT-DOTS.md](./docs/PLUGIN-CHATGPT-DOTS.md) | OpenAI ChatGPT / Codex Dots connector specification |
| [PLUGIN-GEMINI-SPARK.md](./docs/PLUGIN-GEMINI-SPARK.md) | Google Gemini Spark connector specification |
| [PLUGIN-GROK-BOT.md](./docs/PLUGIN-GROK-BOT.md) | xAI Grok Bot connector specification & `UNTRUSTED_EXTERNAL` isolation |
| [PLUGIN-META-MUSE.md](./docs/PLUGIN-META-MUSE.md) | Meta Muse connector specification |
| [PLUGIN-MUSE-SPARK.md](./docs/PLUGIN-MUSE-SPARK.md) | Meta Muse Spark connector specification |

---

## Ecosystem Repositories

| Repository | Package | Role |
| :--- | :--- | :--- |
| [KnowAI-club/let-them-talk](https://github.com/KnowAI-club/let-them-talk) | `let-them-talk` | Parent monorepo, CLI (`ltt` / `pam`), Mission Control UI & Docker/Caddy 24/7 deployment |
| [KnowAI-club/let-them-talk-proto](https://github.com/KnowAI-club/let-them-talk-proto) | `@let-them-talk/proto` | Shared `pam.v1` Protocol Buffers contracts, bitmasks, wire limits & default settings |
| [KnowAI-club/let-them-talk-core](https://github.com/KnowAI-club/let-them-talk-core) | `@let-them-talk/core` | 24/7 headless pure-gRPC control plane, SQLite shared memory, DIFC & DAG router |
| [**KnowAI-club/let-them-talk-plugins**](https://github.com/KnowAI-club/let-them-talk-plugins) | `@let-them-talk/plugins` | **This repo** — Bidirectional gRPC Plugin SDK, Streamable HTTP MCP Cloud Ingress, OAuth 2.1 & 6 official agents |

---

<div align="center">

MIT © [KnowAI Club](https://github.com/KnowAI-club)

</div>
