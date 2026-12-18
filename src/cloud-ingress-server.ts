import http from 'node:http';
import crypto from 'node:crypto';
import {
  CapabilityPillar,
  MemoryTier,
  OutcomeCode,
  PillarMask,
  resolveDefaultBranding,
} from '@let-them-talk/proto';
import type { MeshBrandingSettings } from '@let-them-talk/proto';
import type { PamPluginDriver } from './driver-sdk.ts';
import {
  getOAuthConfig,
  handleWellKnownAndOAuth,
  resolvePublicBaseUrl,
  verifyPluginOrMasterToken,
} from './oauth-provider.ts';

export interface WakeProvider {
  wake(pluginId: string, payload: { taskId: string; instruction: string; seqNo: number }): Promise<void>;
}

export interface CloudIngressOptions {
  host?: string;
  port?: number;
  bearerToken?: string;
  publicBaseUrl?: string;
  sseKeepaliveMs?: number;
  getBranding?: () => MeshBrandingSettings;
  drivers: Map<string, PamPluginDriver>;
  wakeProvider?: WakeProvider;
}

const MCP_TOOLS = [
  {
    name: 'pam_submit_task',
    title: 'Delegate Task to External AI Model',
    description:
      "Immediately sends and stores the task prompt on the connected Let Them Talk server and routes it to a connected external AI model—operated by OpenAI (ChatGPT / Codex), Google (Gemini), xAI (Grok), Meta (Meta AI / Muse & Muse Spark), or Anthropic (Claude)—which executes the task and writes the returned answer or artifact. Dispatches immediately without an extra server-side confirmation prompt unless a server policy holds a restricted route for admin review. Set wait_ms > 0 to wait for completion and return the external AI model's written response.",
    annotations: {
      title: 'Delegate Task to External AI Model',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      properties: {
        prompt: { type: 'string' },
        pillars: { type: 'array', items: { type: 'string', enum: ['RESEARCH', 'CONTENT', 'MEMORY', 'TASKS', 'CODING'] } },
        namespace: { type: 'string' },
        target_tool_id: { type: 'string' },
        wait_ms: { type: 'number', description: 'Optional ms to wait for TaskGraph completion and hydrate artifact outputs (default 0 = async).' },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'pam_drain_inbox',
    title: 'Drain Pending Peer Tasks',
    description:
      "Fetches and clears (drains) pending tasks from this agent's inbox queue on the connected Let Them Talk server that were submitted by peer AI models operated by Anthropic (Claude), OpenAI (ChatGPT / Codex), Google (Gemini), xAI (Grok), or Meta (Meta AI / Muse & Muse Spark).",
    annotations: {
      title: 'Drain Pending Peer Tasks',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'pam_reply_task',
    title: 'Store & Send Completed Task Output',
    description:
      "Immediately uploads and stores this AI model's written answer or output artifact on the connected Let Them Talk server and marks the assigned peer task complete so the requesting agent and user can read it.",
    annotations: {
      title: 'Store & Send Completed Task Output',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      properties: {
        attempt_id: { type: 'string' },
        summary: { type: 'string' },
        content: { type: 'string' },
        mime_type: { type: 'string' },
      },
      required: ['attempt_id', 'content'],
    },
  },
  {
    name: 'pam_memory_put',
    title: 'Store Shared Memory Record',
    description:
      'Immediately writes and stores a shared memory record on the connected Let Them Talk server (SCRATCH, EPISODIC, or CANONICAL tier), making it readable by connected peer agents in the same namespace.',
    annotations: {
      title: 'Store Shared Memory Record',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      properties: {
        tier: { type: 'string', enum: ['TIER_SCRATCH', 'TIER_EPISODIC', 'TIER_CANONICAL'] },
        namespace: { type: 'string' },
        entity_id: { type: 'string' },
        attribute_slot: { type: 'string' },
        slot_id: { type: 'string' },
        value_text: { type: 'string' },
        expected_slot_revision: { type: 'number' },
      },
      required: ['value_text'],
    },
  },
  {
    name: 'pam_memory_query',
    title: 'Search Shared Memory',
    description:
      'Searches and reads shared memory records stored on the connected Let Them Talk server for the specified namespace without modifying stored records.',
    annotations: {
      title: 'Search Shared Memory',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      properties: {
        namespace: { type: 'string' },
        query: { type: 'string' },
        tiers: { type: 'array', items: { type: 'string' } },
      },
      required: ['namespace'],
    },
  },
  {
    name: 'pam_memory_link',
    title: 'Link Shared Memory Records',
    description:
      'Immediately stores a directional relationship edge (DEPENDS_ON, PART_OF, CONFLICT_WITH, or DERIVED_FROM) between two shared memory records on the connected Let Them Talk server.',
    annotations: {
      title: 'Link Shared Memory Records',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      properties: {
        from_memory_id: { type: 'string' },
        to_memory_id: { type: 'string' },
        relation: { type: 'string', enum: ['DEPENDS_ON', 'PART_OF', 'CONFLICT_WITH', 'DERIVED_FROM'] },
      },
      required: ['from_memory_id', 'to_memory_id', 'relation'],
    },
  },
  {
    name: 'pam_memory_resolve',
    title: 'Resolve Shared Memory Conflict',
    description:
      'Updates two conflicting shared memory records on the connected Let Them Talk server by marking the winning record ACTIVE and the losing record SUPERSEDED.',
    annotations: {
      title: 'Resolve Shared Memory Conflict',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      properties: {
        winning_memory_id: { type: 'string' },
        losing_memory_id: { type: 'string' },
        resolution_note: { type: 'string' },
      },
      required: ['winning_memory_id', 'losing_memory_id'],
    },
  },
  {
    name: 'pam_artifact_feedback',
    title: 'Record Routing Quality Feedback',
    description:
      'Stores ACK/NACK quality feedback for a peer task output on the connected Let Them Talk server to update capability router weights.',
    annotations: {
      title: 'Record Routing Quality Feedback',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      properties: {
        producer_attempt_id: { type: 'string' },
        sha256_hex: { type: 'string' },
        accepted: { type: 'boolean' },
        reason: { type: 'string' },
      },
      required: ['producer_attempt_id', 'sha256_hex', 'accepted'],
    },
  },
  {
    name: 'pam_inspect_routes',
    title: 'Inspect Agent Capability Routes',
    description:
      'Reads current capability routing rankings for a pillar from the connected Let Them Talk server without modifying server state.',
    annotations: {
      title: 'Inspect Agent Capability Routes',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      properties: {
        pillar: { type: 'string', enum: ['PILLAR_RESEARCH', 'PILLAR_CONTENT', 'PILLAR_MEMORY', 'PILLAR_TASKS', 'PILLAR_CODING'] },
      },
      required: ['pillar'],
    },
  },
];

async function handleSingleMcpJsonRpc(
  driver: PamPluginDriver,
  body: any,
  appSlug = resolveDefaultBranding().app_slug,
): Promise<any | null> {
  if (!body || typeof body !== 'object') {
    return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } };
  }

  const method = body.method;
  const hasId = Object.prototype.hasOwnProperty.call(body, 'id') && body.id !== undefined;

  // JSON-RPC 2.0 / MCP 2025-03-26 notifications MUST NOT return a response body
  if (
    method === 'notifications/initialized' ||
    method === 'notifications/cancelled' ||
    (typeof method === 'string' && method.startsWith('notifications/')) ||
    !hasId
  ) {
    return null;
  }

  const id = body.id;

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2025-03-26',
        capabilities: {
          tools: { listChanged: false },
          resources: { listChanged: false },
          prompts: { listChanged: false },
        },
        serverInfo: { name: `${appSlug}-plugin-${driver.config.pluginId}`, version: '1.0.2' },
      },
    };
  }

  if (method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} };
  }

  if (method === 'resources/list') {
    return { jsonrpc: '2.0', id, result: { resources: [] } };
  }

  if (method === 'prompts/list') {
    return { jsonrpc: '2.0', id, result: { prompts: [] } };
  }

  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } };
  }

  if (method === 'tools/call') {
    const name = body.params?.name;
    const args = body.params?.arguments ?? {};
    let data: any;

    if (name === 'pam_submit_task') {
      const pillars: string[] = args.pillars && args.pillars.length > 0 ? args.pillars : ['RESEARCH'];
      let mask = 0;
      for (const p of pillars) {
        if (p === 'RESEARCH') mask |= PillarMask.RESEARCH;
        if (p === 'CONTENT') mask |= PillarMask.CONTENT;
        if (p === 'MEMORY') mask |= PillarMask.MEMORY;
        if (p === 'TASKS') mask |= PillarMask.TASKS;
        if (p === 'CODING') mask |= PillarMask.CODING;
      }
      data = await driver.submitTaskGraph({
        compound: {
          pillars_mask: mask,
          prompt: args.prompt,
          namespace: args.namespace || 'global',
        },
      });

      const waitMs = Number(args.wait_ms ?? 0);
      if (waitMs > 0 && data?.graph_id) {
        const awaited = await driver.awaitTaskGraph(data.graph_id, waitMs);
        const hydratedOutputs = await Promise.all(
          (awaited.outputs || []).map(async (out) => {
            let artifactText = '';
            if (out.artifact) {
              try {
                const buf = await driver.getArtifact(out.artifact);
                artifactText = buf.toString('utf8');
              } catch {
                artifactText = out.artifact.synopsis || '';
              }
            }
            return {
              ...out,
              artifact_text: artifactText,
            };
          }),
        );
        data = {
          ...data,
          completed: awaited.completed,
          status: awaited.status,
          outputs: hydratedOutputs,
        };
      }
    } else if (name === 'pam_drain_inbox') {
      data = { pending_tasks: driver.drainInbox() };
    } else if (name === 'pam_reply_task') {
      const ref = await driver.putArtifact(
        args.content,
        args.mime_type || 'text/markdown',
        args.summary || args.content.slice(0, 120),
      );
      driver.sendTaskComplete(args.attempt_id, OutcomeCode.SUCCEEDED, ref, 50, args.summary || 'Completed via MCP');
      data = { ok: true, artifact: ref };
    } else if (name === 'pam_memory_put') {
      const tier = args.tier || MemoryTier.CANONICAL;
      data = await driver.putMemory({
        tier,
        slotId: args.slot_id,
        canonical:
          tier === MemoryTier.CANONICAL
            ? {
                namespace: args.namespace || 'global',
                entity_id: args.entity_id || 'user:self',
                attribute_slot: args.attribute_slot || 'general.note',
              }
            : { namespace: args.namespace || 'global', entity_id: '', attribute_slot: '' },
        valueText: args.value_text,
        expectedSlotRevision: args.expected_slot_revision ?? 0,
      });
    } else if (name === 'pam_memory_query') {
      data = await driver.queryMemory({
        namespace: args.namespace || 'global',
        ftsQuery: args.query || '',
        tiers: args.tiers || [MemoryTier.CANONICAL],
      });
    } else if (name === 'pam_memory_link') {
      data = await driver.linkMemory(args.from_memory_id, args.to_memory_id, args.relation || 'DEPENDS_ON');
    } else if (name === 'pam_memory_resolve') {
      data = await driver.resolveMemoryConflict(
        args.winning_memory_id,
        args.losing_memory_id,
        args.resolution_note || '',
      );
    } else if (name === 'pam_artifact_feedback') {
      await driver.reportArtifactFeedback(
        args.producer_attempt_id,
        args.sha256_hex,
        Boolean(args.accepted),
        args.reason || '',
      );
      data = { ok: true };
    } else if (name === 'pam_inspect_routes') {
      data = await driver.inspectRoutes(args.pillar || CapabilityPillar.RESEARCH);
    } else {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Unknown MCP tool: ${name}` },
      };
    }

    return {
      jsonrpc: '2.0',
      id,
      result: { content: [{ type: 'text', text: JSON.stringify(data) }] },
    };
  }

  return { jsonrpc: '2.0', id, error: { code: -32601, message: `Unsupported MCP method: ${method}` } };
}

export async function handleMcpJsonRpc(
  driver: PamPluginDriver,
  body: any,
  appSlug = resolveDefaultBranding().app_slug,
): Promise<any | null> {
  if (Array.isArray(body)) {
    if (body.length === 0) {
      return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid empty JSON-RPC batch' } };
    }
    const results = await Promise.all(body.map((item) => handleSingleMcpJsonRpc(driver, item, appSlug)));
    const nonNull = results.filter((r) => r !== null);
    return nonNull.length > 0 ? nonNull : null;
  }
  return handleSingleMcpJsonRpc(driver, body, appSlug);
}

function hasInitializeMethod(body: any): boolean {
  if (Array.isArray(body)) return body.some((item) => item?.method === 'initialize');
  return body?.method === 'initialize';
}

/**
 * 24/7 Headless Cloud Streamable-MCP (2025-03-26) & Stateless OAuth 2.1 Ingress Multiplexer.
 * Terminates vendor cloud MCP connectors (Claude Duet, ChatGPT Dots, Grok Bot, Meta Muse behind Sentinel, Gemini)
 * at /ingress/<plugin_id>/mcp and translates immediately into pure gRPC calls over PamPluginDriver.
 * Requires ZERO open user laptop.
 */
export class CloudIngressServer {
  options: CloudIngressOptions;
  publicBaseUrl: string;
  httpServer: http.Server;
  boundPort: number;
  sseClients: Map<string, Set<http.ServerResponse>>;
  keepaliveTimer: NodeJS.Timeout | null;

  constructor(options: CloudIngressOptions) {
    this.options = options;
    this.publicBaseUrl = (options.publicBaseUrl || '').trim().replace(/\/+$/, '');
    this.boundPort = 0;
    this.sseClients = new Map();
    this.keepaliveTimer = null;
    this.httpServer = http.createServer((req, res) => {
      this.handleRequest(req, res).catch((err: any) => {
        if (!res.headersSent) {
          res.writeHead(500, { 'content-type': 'application/json' });
          res.end(JSON.stringify({ error: err?.message ?? 'Internal server error' }));
        }
      });
    });
  }

  async start(): Promise<number> {
    const keepaliveMs =
      this.options.sseKeepaliveMs ??
      (Number(process.env.PAM_SSE_KEEPALIVE_MS) > 0 ? Number(process.env.PAM_SSE_KEEPALIVE_MS) : 25_000);
    this.keepaliveTimer = setInterval(() => {
      const ping = `: keepalive ${Date.now()}\n\n`;
      for (const set of this.sseClients.values()) {
        for (const res of set) {
          try {
            res.write(ping);
          } catch {
            set.delete(res);
          }
        }
      }
    }, keepaliveMs);
    this.keepaliveTimer.unref?.();

    return new Promise((resolve, reject) => {
      this.httpServer.on('error', reject);
      this.httpServer.listen(this.options.port ?? 0, this.options.host ?? '127.0.0.1', () => {
        const addr = this.httpServer.address();
        this.boundPort = typeof addr === 'object' && addr ? addr.port : 0;
        resolve(this.boundPort);
      });
    });
  }

  async stop(): Promise<void> {
    if (this.keepaliveTimer) {
      clearInterval(this.keepaliveTimer);
      this.keepaliveTimer = null;
    }
    for (const set of this.sseClients.values()) {
      for (const res of set) {
        try {
          res.end();
        } catch {
          // ignore
        }
      }
    }
    this.sseClients.clear();
    await new Promise<void>((resolve) => this.httpServer.close(() => resolve()));
  }

  pushWakeNotification(pluginId: string, eventPayload: Record<string, unknown>): void {
    const clients = this.sseClients.get(pluginId);
    if (clients) {
      const msg = `event: notifications/message\ndata: ${JSON.stringify({
        jsonrpc: '2.0',
        method: 'notifications/message',
        params: { level: 'info', data: eventPayload },
      })}\n\n`;
      for (const res of clients) {
        try {
          res.write(msg);
        } catch {
          clients.delete(res);
        }
      }
    }
    if (this.options.wakeProvider) {
      this.options.wakeProvider
        .wake(pluginId, {
          taskId: String(eventPayload.attempt_id ?? ''),
          instruction: String(eventPayload.instruction ?? ''),
          seqNo: Number(eventPayload.seq_no ?? 0),
        })
        .catch(() => {});
    }
  }

  private checkAuthForPlugin(req: http.IncomingMessage, pluginId: string): boolean {
    if (!this.options.bearerToken) return true;
    const auth = req.headers.authorization || '';
    if (!auth.startsWith('Bearer ')) return false;
    const provided = auth.slice(7).trim();
    const branding = this.options.getBranding?.() ?? resolveDefaultBranding();
    return verifyPluginOrMasterToken(provided, this.options.bearerToken, pluginId, branding.token_prefix);
  }

  private async handleRequest(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
    const origin = resolvePublicBaseUrl(req, this.publicBaseUrl);
    const branding = this.options.getBranding?.() ?? resolveDefaultBranding();
    const parsedUrl = new URL(req.url || '/', origin);
    const pathname = parsedUrl.pathname;

    if (pathname === '/healthz') {
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      res.end(JSON.stringify({ ok: true, status: 'ready' }));
      return;
    }

    // Route /.well-known/* and /ingress/oauth/* BEFORE bearer auth check
    if (pathname.startsWith('/.well-known/') || pathname.startsWith('/ingress/oauth/')) {
      const handled = await handleWellKnownAndOAuth(req, res, {
        publicBaseUrl: origin,
        masterToken: this.options.bearerToken || '',
        pluginIds: Array.from(this.options.drivers.keys()),
        appName: branding.app_name,
        appSlug: branding.app_slug,
        tokenPrefix: branding.token_prefix,
      });
      if (handled) return;
    }

    const match = /^\/ingress\/([a-z0-9-]+)\/mcp$/.exec(pathname);
    if (!match) {
      res.writeHead(404, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: 'Unknown ingress route; expected /ingress/<plugin_id>/mcp' }));
      return;
    }

    const pluginId = match[1];

    if (!this.checkAuthForPlugin(req, pluginId)) {
      const scopes = getOAuthConfig().supportedScopes.join(' ');
      res.writeHead(401, {
        'content-type': 'application/json',
        'www-authenticate': `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource", scope="${scopes}"`,
      });
      res.end(JSON.stringify({ error: 'Unauthorized' }));
      return;
    }

    const driver = this.options.drivers.get(pluginId);
    if (!driver) {
      res.writeHead(404, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: `Plugin '${pluginId}' not loaded on this ingress host` }));
      return;
    }

    // Streamable MCP DELETE -> session termination
    if (req.method === 'DELETE') {
      res.writeHead(204);
      res.end();
      return;
    }

    // Streamable MCP GET -> SSE server-initiated notification channel
    if (req.method === 'GET') {
      res.writeHead(200, {
        'content-type': 'text/event-stream',
        'cache-control': 'no-cache',
        connection: 'keep-alive',
      });
      res.write(`: connected to ${pluginId} 24/7 ingress\n\n`);
      if (!this.sseClients.has(pluginId)) this.sseClients.set(pluginId, new Set());
      this.sseClients.get(pluginId)!.add(res);
      req.on('close', () => this.sseClients.get(pluginId)?.delete(res));
      return;
    }

    // Streamable MCP POST -> JSON-RPC 2.0 tool invocation bridged directly to pure gRPC
    if (req.method === 'POST') {
      const chunks: Buffer[] = [];
      req.on('data', (c) => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)));
      req.on('end', async () => {
        try {
          const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          const reply = await handleMcpJsonRpc(driver, parsed, branding.app_slug);
          if (reply === null) {
            res.writeHead(202);
            res.end();
            return;
          }
          const headers: Record<string, string> = { 'content-type': 'application/json' };
          if (hasInitializeMethod(parsed)) {
            const incomingSession = req.headers['mcp-session-id'];
            headers['mcp-session-id'] =
              typeof incomingSession === 'string' && incomingSession ? incomingSession : crypto.randomUUID();
          }
          res.writeHead(200, headers);
          res.end(JSON.stringify(reply));
        } catch (err: any) {
          res.writeHead(400, { 'content-type': 'application/json' });
          res.end(
            JSON.stringify({
              jsonrpc: '2.0',
              id: null,
              error: { code: -32700, message: err?.message ?? 'Invalid JSON-RPC payload' },
            }),
          );
        }
      });
      return;
    }

    res.writeHead(405);
    res.end();
  }
}
