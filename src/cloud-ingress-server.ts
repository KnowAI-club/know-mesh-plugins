import http from 'node:http';
import crypto from 'node:crypto';
import {
  CapabilityPillar,
  MemoryTier,
  OutcomeCode,
  PillarMask,
} from '@know-mesh/proto';
import type { PamPluginDriver } from './driver-sdk.ts';

export interface WakeProvider {
  wake(pluginId: string, payload: { taskId: string; instruction: string; seqNo: number }): Promise<void>;
}

export interface CloudIngressOptions {
  host?: string;
  port?: number;
  bearerToken?: string;
  drivers: Map<string, PamPluginDriver>;
  wakeProvider?: WakeProvider;
}

const MCP_TOOLS = [
  {
    name: 'pam_submit_task',
    description: 'Delegate a single-pillar or multi-pillar task graph across connected 24/7 personal agents over pure gRPC.',
    inputSchema: {
      type: 'object',
      properties: {
        prompt: { type: 'string' },
        pillars: { type: 'array', items: { type: 'string', enum: ['RESEARCH', 'CONTENT', 'MEMORY', 'TASKS', 'CODING'] } },
        namespace: { type: 'string' },
        target_tool_id: { type: 'string' },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'pam_drain_inbox',
    description: 'Drain pending 24/7 tasks assigned to this personal agent by peer agents.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'pam_reply_task',
    description: 'Complete an assigned peer task and commit the output artifact to the Control Server CAS.',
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
    description: 'Write a fact to the built-in Control Server 3-Tier Shared Memory (SCRATCH, EPISODIC, or CANONICAL).',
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
    description: 'Search built-in Control Server Shared Memory via FTS5 with automatic DIFC taint tracking.',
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
    name: 'pam_inspect_routes',
    description: 'Inspect live Bandit Utility Router rankings for any capability pillar.',
    inputSchema: {
      type: 'object',
      properties: {
        pillar: { type: 'string', enum: ['PILLAR_RESEARCH', 'PILLAR_CONTENT', 'PILLAR_MEMORY', 'PILLAR_TASKS', 'PILLAR_CODING'] },
      },
      required: ['pillar'],
    },
  },
];

export async function handleMcpJsonRpc(driver: PamPluginDriver, body: any): Promise<any> {
  const id = body.id ?? null;
  const method = body.method;

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2025-03-26',
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: `know-mesh-plugin-${driver.config.pluginId}`, version: '1.0.0' },
      },
    };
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

/**
 * 24/7 Headless Cloud Streamable-MCP & Async Push-Wake Multiplexer.
 * Terminates vendor cloud MCP connectors (Claude Duet, ChatGPT Dots, Grok Bot, Meta Muse behind Sentinel, Gemini)
 * at /ingress/<plugin_id>/mcp and translates immediately into pure gRPC calls over PamPluginDriver.
 * Requires ZERO open user laptop.
 */
export class CloudIngressServer {
  options: CloudIngressOptions;
  httpServer: http.Server;
  boundPort: number;
  sseClients: Map<string, Set<http.ServerResponse>>;
  keepaliveTimer: NodeJS.Timeout | null;

  constructor(options: CloudIngressOptions) {
    this.options = options;
    this.boundPort = 0;
    this.sseClients = new Map();
    this.keepaliveTimer = null;
    this.httpServer = http.createServer((req, res) => this.handleRequest(req, res));
  }

  async start(): Promise<number> {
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
    }, 25_000);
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

  private checkAuth(req: http.IncomingMessage): boolean {
    if (!this.options.bearerToken) return true;
    const auth = req.headers.authorization || '';
    const expected = `Bearer ${this.options.bearerToken}`;
    const ba = Buffer.from(auth);
    const bb = Buffer.from(expected);
    return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
  }

  private handleRequest(req: http.IncomingMessage, res: http.ServerResponse): void {
    const url = req.url || '/';
    if (url === '/healthz') {
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      res.end(JSON.stringify({ ok: true, status: 'ready' }));
      return;
    }

    if (!this.checkAuth(req)) {
      res.writeHead(401, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: 'Unauthorized' }));
      return;
    }

    const match = /^\/ingress\/([a-z0-9-]+)\/mcp$/.exec(url);
    if (!match) {
      res.writeHead(404, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: 'Unknown ingress route; expected /ingress/<plugin_id>/mcp' }));
      return;
    }

    const pluginId = match[1];
    const driver = this.options.drivers.get(pluginId);
    if (!driver) {
      res.writeHead(404, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: `Plugin '${pluginId}' not loaded on this ingress host` }));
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
          const reply = await handleMcpJsonRpc(driver, parsed);
          res.writeHead(200, { 'content-type': 'application/json' });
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
