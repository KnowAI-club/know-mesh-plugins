# Component 04: 24/7 Outbound Async Wake Dispatcher (`WebhookWakeProvider`)

- **File:** `packages/plugins/src/wake-dispatcher.ts`
- **Package:** `@let-them-talk/plugins` (`KnowAI-club/let-them-talk-plugins`)
- **24/7 Cloud Role:** Delivers authenticated outbound HTTPS webhook pings whenever `CloudIngressServer.pushWakeNotification(pluginId, payload)` fires, allowing sleeping cloud VMs, Slack/WhatsApp relays, or scheduled agent runners to wake up immediately and drain their Let Them Talk inbox via `pam_drain_inbox`.

---

## 1. Environment Variable Resolution

For any target `pluginId` (e.g., `claude-duet`, `grok-bot`), `WebhookWakeProvider.resolveWebhookUrl(pluginId)` checks:
1. Per-plugin URL: `PAM_WAKE_<PLUGIN_ID_UPPER_SNAKE>_URL`
   - `claude-duet` $\rightarrow$ `PAM_WAKE_CLAUDE_DUET_URL`
   - `chatgpt-dots` $\rightarrow$ `PAM_WAKE_CHATGPT_DOTS_URL`
   - `gemini-spark` $\rightarrow$ `PAM_WAKE_GEMINI_SPARK_URL`
   - `grok-bot` $\rightarrow$ `PAM_WAKE_GROK_BOT_URL`
   - `meta-muse` $\rightarrow$ `PAM_WAKE_META_MUSE_URL`
   - `muse-spark` $\rightarrow$ `PAM_WAKE_MUSE_SPARK_URL`
2. Global fallback URL: `PAM_WAKE_WEBHOOK_URL`

If neither variable is set, `wake()` exits cleanly as a no-op.

---

## 2. Cryptographic Signing & Delivery Guarantees

- **Signature Header:** `X-Pam-Signature-256: sha256=<hmac_sha256_hex>` computed over the exact raw UTF-8 JSON body using `signingSecret` (`PAM_WAKE_SIGNING_SECRET` $\rightarrow$ `PAM_SHARED_SECRET`).
- **Additional Headers:** `Content-Type: application/json`, `X-Pam-Plugin-Id: <pluginId>`, `User-Agent: let-them-talk-wake-dispatcher/1.0`.
- **Timeout & Retries:** Uses native Node `fetch` with `AbortSignal.timeout(5000)` (5s timeout) and up to **2 retries** (3 total attempts) with linear backoff on network errors, HTTP `429`, or HTTP `5xx`. Non-429 `4xx` responses fail fast without retrying.

### JSON Payload Schema
```json
{
  "event": "pam.task.wake",
  "plugin_id": "claude-duet",
  "task_id": "att_1234",
  "instruction": "Review PR #42 and run unit tests",
  "seq_no": 17,
  "dispatched_at_ms": 1766059427000
}
```
