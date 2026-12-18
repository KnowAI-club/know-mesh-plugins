# Component 02: 24/7 Cloud Streamable-MCP Ingress, OAuth 2.1 & Plugin Supervisor

- **Files:**
  - `packages/plugins/src/cloud-ingress-server.ts` (`CloudIngressServer`, `handleMcpJsonRpc`)
  - `packages/plugins/src/oauth-provider.ts` (`derivePluginIngressToken`, `verifyPluginOrMasterToken`, `handleWellKnownAndOAuth`)
  - `packages/plugins/src/supervisor.ts` (`PluginProcessSupervisor`)
  - `packages/plugins/src/mcp-stdio-bridge.ts` (`attachStdioMcpBridge` — optional dev CLI adapter)
- **24/7 Cloud Role:** Allows cloud-hosted 24/7 personal agents (**Claude Duet**, **ChatGPT Dots**, **Grok Bot**, **Meta Muse behind Sentinel**, **Gemini Spark**, **Muse Spark**) to connect directly over public CA-signed TLS `:443` (terminated by Caddy in front of `CloudIngressServer`) with **zero personal laptop open**. Translates vendor-facing Streamable MCP `2025-03-26` JSON-RPC 2.0 immediately into pure gRPC calls to `ControlPlaneServer`.

---

## 1. Per-Agent Scoped Tokens & Stateless OAuth 2.1 (RFC 9728 + RFC 7591 + PKCE)

`CloudIngressServer` routes `/.well-known/*` and `/ingress/oauth/*` through `handleWellKnownAndOAuth` **before** bearer authentication so any vendor MCP connector can auto-discover OAuth 2.1 metadata.

### Scoped Token Derivation & Verification
- `derivePluginIngressToken(masterToken, pluginId)` deterministically computes:
  `km_<pluginIdWithoutHyphens>_<HMAC_SHA256(masterToken, "ingress:" + pluginId).slice(0, 40)>`
- `verifyPluginOrMasterToken(provided, masterToken, pluginId)` performs constant-time (`crypto.timingSafeEqual`) verification and accepts:
  1. The `masterToken`
  2. The per-agent derived token for `pluginId` (strictly rejected on any other `/ingress/<other_plugin>/mcp` route)
  3. A valid HMAC-signed stateless OAuth 2.1 access token (`kmo_<b64url>.<sig>`) whose `sub` is `pluginId` or `*` and `exp > Date.now()`

### OAuth 2.1 & Discovery Endpoints

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/.well-known/oauth-protected-resource` | `GET` | RFC 9728 Protected Resource Metadata (`resource`, `authorization_servers`, `scopes_supported`, `bearer_methods_supported`, `resource_documentation`). |
| `/.well-known/oauth-authorization-server` & `/.well-known/openid-configuration` | `GET` | RFC 8414 / OIDC discovery metadata pointing to `/ingress/oauth/{authorize,token,register}` with `S256` PKCE. |
| `/ingress/oauth/register` | `POST` | RFC 7591 Dynamic Client Registration returning `201` with `client_id`, `client_name`, `redirect_uris`, `grant_types`, `token_endpoint_auth_method: "none"`. |
| `/ingress/oauth/authorize` | `GET` | Renders HTML consent form carrying hidden OAuth + PKCE parameters and prompting for the user's Let Them Talk token. |
| `/ingress/oauth/authorize` | `POST` | Validates master or scoped plugin token (JSON or `application/x-www-form-urlencoded`), mints a 5-minute HMAC-signed stateless `code`, and redirects `302` (or returns JSON `{ code, redirect_to }` when `Accept: application/json`). |
| `/ingress/oauth/token` | `POST` | Supports `authorization_code` (with PKCE `S256` verification), `refresh_token` rotation, and `client_credentials` (`client_id` = `plugin_id` or `*`). Issues 24h `access_token` + 30d `refresh_token`. |

On `401 Unauthorized` at `/ingress/<plugin_id>/mcp`, `CloudIngressServer` returns the RFC 9728 challenge header:
`WWW-Authenticate: Bearer resource_metadata="${publicBaseUrl}/.well-known/oauth-protected-resource", scope="mcp:tools mcp:memory offline_access"`.

---

## 2. Streamable MCP `2025-03-26` Ingress Endpoints & Tool Surface

| Endpoint | Method | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `/healthz` | `GET` | None | Minimal liveness probe returning `{"ok":true,"status":"ready"}`. |
| `/ingress/<plugin_id>/mcp` | `POST` | Scoped Bearer / OAuth 2.1 | Streamable MCP `2025-03-26` JSON-RPC 2.0 handler supporting single requests, JSON-RPC batch arrays, `Mcp-Session-Id` header on `initialize`, `HTTP 202 Accepted` (empty body) for notifications (`notifications/initialized`, `notifications/cancelled`, or any notification without `id`), `ping`, `resources/list`, `prompts/list`, `tools/list`, and `tools/call`. |
| `/ingress/<plugin_id>/mcp` | `GET` | Scoped Bearer / OAuth 2.1 | Server-Sent Events (`text/event-stream`) server-initiated notification channel with `25s` `: keepalive` comments. |
| `/ingress/<plugin_id>/mcp` | `DELETE` | Scoped Bearer / OAuth 2.1 | Terminates an MCP session (`204 No Content`). |

### Exposed MCP Tools (Identical Across All 6 Agents)
1. `pam_submit_task` (`prompt`, `pillars[]`, `namespace`, `target_tool_id`, `wait_ms?`) $\rightarrow$ `ControlPlaneService.SubmitTaskGraph` (+ optional `AwaitTaskGraph` with hydrated `artifact_text` when `wait_ms > 0`)
2. `pam_drain_inbox` $\rightarrow$ returns queued 24/7 peer `TaskDispatch` assignments
3. `pam_reply_task` (`attempt_id`, `content`, `summary`, `mime_type`) $\rightarrow$ `ArtifactCasService` + `TaskComplete`
4. `pam_memory_put` (`tier`, `namespace`, `entity_id`, `attribute_slot`, `value_text`, `expected_slot_revision`) $\rightarrow$ `MemoryGovernanceService.PutMemory`
5. `pam_memory_query` (`namespace`, `query`, `tiers[]`) $\rightarrow$ `MemoryGovernanceService.QueryMemory`
6. `pam_memory_link` (`from_memory_id`, `to_memory_id`, `relation`) $\rightarrow$ `MemoryGovernanceService.LinkMemory`
7. `pam_memory_resolve` (`winning_memory_id`, `losing_memory_id`, `resolution_note`) $\rightarrow$ `MemoryGovernanceService.ResolveMemoryConflict`
8. `pam_artifact_feedback` (`producer_attempt_id`, `sha256_hex`, `accepted`, `reason`) $\rightarrow$ `ControlPlaneService.ReportArtifactFeedback`
9. `pam_inspect_routes` (`pillar`) $\rightarrow$ `MemoryGovernanceService.InspectRoutes`

---

## 3. Out-of-Process Supervisor & Async Wake Pipeline
- `PluginProcessSupervisor` spawns each agent plugin's standalone `catalog/<plugin_id>/driver.ts` in an isolated child process and restarts crashed plugins with exponential backoff (`1s` $\rightarrow$ `32s` cap) so a misbehaving vendor wrapper never takes down `pam-core`.
- `pushWakeNotification(pluginId, payload)` pushes an SSE `notifications/message` event on any open stream AND invokes the pluggable `WakeProvider` hook (e.g., `WebhookWakeProvider` in `wake-dispatcher.ts`) to wake sleeping cloud VMs at 3 AM.
