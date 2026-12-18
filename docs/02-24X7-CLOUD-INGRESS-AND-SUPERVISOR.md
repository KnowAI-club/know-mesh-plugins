# Component 02: 24/7 Cloud Streamable-MCP Ingress, Async Wake & Plugin Supervisor

- **Files:**
  - `packages/plugins/src/cloud-ingress-server.ts` (`CloudIngressServer`)
  - `packages/plugins/src/supervisor.ts` (`PluginProcessSupervisor`)
  - `packages/plugins/src/mcp-stdio-bridge.ts` (`attachStdioMcpBridge` — optional dev CLI adapter)
- **24/7 Cloud Role:** Allows cloud-hosted 24/7 personal agents (**Claude Duet**, **ChatGPT Dots**, **Grok Bot**, **Meta Muse behind Sentinel**, **Gemini Spark**) to connect directly over public CA-signed TLS `:443` (terminated by Caddy in front of `CloudIngressServer`) with **zero personal laptop open**. Translates vendor-facing Streamable MCP JSON-RPC 2.0 immediately into pure gRPC calls to `ControlPlaneServer`.

---

## 1. Ingress Endpoints & MCP Tool Surface

| Endpoint | Method | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `/healthz` | `GET` | None | Minimal liveness probe returning `{"ok":true,"status":"ready"}` without exposing internal plugin inventory. |
| `/ingress/<plugin_id>/mcp` | `POST` | `Authorization: Bearer <token>` | Streamable MCP JSON-RPC 2.0 tool execution (`initialize`, `tools/list`, `tools/call`) bridged directly into `PamPluginDriver` gRPC RPCs. |
| `/ingress/<plugin_id>/mcp` | `GET` | `Authorization: Bearer <token>` | Server-Sent Events (`text/event-stream`) server-initiated notification channel with `25s` `: keepalive` comments (stays inside upstream Nginx `3600s` read timeout). |

### Exposed MCP Tools (Identical Across All 6 Agents)
1. `pam_submit_task` (`prompt`, `pillars[]`, `namespace`, `target_tool_id`) $\rightarrow$ `ControlPlaneService.SubmitTaskGraph`
2. `pam_drain_inbox` $\rightarrow$ returns queued 24/7 peer `TaskDispatch` assignments
3. `pam_reply_task` (`attempt_id`, `content`, `summary`, `mime_type`) $\rightarrow$ `ArtifactCasService` + `TaskComplete`
4. `pam_memory_put` (`tier`, `namespace`, `entity_id`, `attribute_slot`, `value_text`, `expected_slot_revision`) $\rightarrow$ `MemoryGovernanceService.PutMemory`
5. `pam_memory_query` (`namespace`, `query`, `tiers[]`) $\rightarrow$ `MemoryGovernanceService.QueryMemory`
6. `pam_inspect_routes` (`pillar`) $\rightarrow$ `MemoryGovernanceService.InspectRoutes`

---

## 2. Out-of-Process Supervisor & Async Wake Pipeline
- `PluginProcessSupervisor` spawns each agent plugin in an isolated child process and restarts crashed plugins with exponential backoff (`1s` $\rightarrow$ `32s` cap) so a misbehaving vendor wrapper never takes down `pam-core`.
- `pushWakeNotification(pluginId, payload)` pushes an SSE `notifications/message` event on any open stream AND invokes the pluggable `WakeProvider` hook (e.g., outbound Slack/Email/WhatsApp/Webhook ping) to wake sleeping cloud VMs at 3 AM.
