import crypto from 'node:crypto';
import type { WakeProvider } from './cloud-ingress-server.ts';

export interface WebhookWakeProviderOptions {
  signingSecret?: string;
  timeoutMs?: number;
  maxRetries?: number;
  env?: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
}

/**
 * 24/7 Outbound Async Wake Dispatcher implementing WakeProvider.
 * Resolves per-plugin webhook URL via PAM_WAKE_<PLUGIN_ID_UPPER_SNAKE>_URL
 * (or fallback PAM_WAKE_WEBHOOK_URL), signs payloads with HMAC-SHA256
 * (`X-Pam-Signature-256: sha256=<hex>`), and delivers via native fetch with
 * 5s timeout and up to 2 retries.
 */
export class WebhookWakeProvider implements WakeProvider {
  signingSecret: string;
  timeoutMs: number;
  maxRetries: number;
  env: NodeJS.ProcessEnv;
  fetchImpl: typeof fetch;

  constructor(options: WebhookWakeProviderOptions = {}) {
    this.env = options.env ?? process.env;
    this.signingSecret =
      options.signingSecret ??
      this.env.PAM_WAKE_SIGNING_SECRET ??
      this.env.PAM_SHARED_SECRET ??
      'know-mesh-dev-secret';
    this.timeoutMs = options.timeoutMs ?? 5_000;
    this.maxRetries = options.maxRetries ?? 2;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
  }

  resolveWebhookUrl(pluginId: string): string | null {
    const upperSnake = pluginId.toUpperCase().replace(/[^A-Z0-9]+/g, '_');
    const perPluginKey = `PAM_WAKE_${upperSnake}_URL`;
    const url = this.env[perPluginKey] || this.env.PAM_WAKE_WEBHOOK_URL || '';
    return url.trim() ? url.trim() : null;
  }

  signPayload(bodyJson: string): string {
    const mac = crypto.createHmac('sha256', this.signingSecret).update(bodyJson).digest('hex');
    return `sha256=${mac}`;
  }

  async wake(pluginId: string, payload: { taskId: string; instruction: string; seqNo: number }): Promise<void> {
    const targetUrl = this.resolveWebhookUrl(pluginId);
    if (!targetUrl) return;

    const bodyJson = JSON.stringify({
      event: 'pam.task.wake',
      plugin_id: pluginId,
      task_id: payload.taskId,
      instruction: payload.instruction,
      seq_no: payload.seqNo,
      dispatched_at_ms: Date.now(),
    });
    const signature = this.signPayload(bodyJson);

    let lastError: unknown = null;
    const totalAttempts = 1 + Math.max(0, this.maxRetries);

    for (let attempt = 1; attempt <= totalAttempts; attempt += 1) {
      try {
        const response = await this.fetchImpl(targetUrl, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'user-agent': 'know-mesh-wake-dispatcher/1.0',
            'x-pam-plugin-id': pluginId,
            'x-pam-signature-256': signature,
          },
          body: bodyJson,
          signal: AbortSignal.timeout(this.timeoutMs),
        });

        if (response.ok) return;
        if (response.status >= 400 && response.status < 500 && response.status !== 429) {
          throw new Error(`Wake webhook rejected with HTTP ${response.status}`);
        }
        lastError = new Error(`Wake webhook transient HTTP ${response.status}`);
      } catch (err) {
        lastError = err;
      }

      if (attempt < totalAttempts) {
        const backoffMs = Math.min(2_000, 250 * attempt);
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
      }
    }

    throw lastError instanceof Error ? lastError : new Error('Wake webhook delivery failed');
  }
}
