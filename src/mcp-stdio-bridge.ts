import readline from 'node:readline';
import type { PamPluginDriver } from './driver-sdk.ts';
import { handleMcpJsonRpc } from './cloud-ingress-server.ts';

/**
 * Optional local-developer stdio MCP bridge (for local CLIs like Claude Code, Muse Code, Gemini CLI).
 * Note: Production 24/7 cloud personal agents use CloudIngressServer (/ingress/<plugin>/mcp) instead,
 * requiring zero open user computer.
 */
export function attachStdioMcpBridge(driver: PamPluginDriver): void {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const req = JSON.parse(trimmed);
      const reply = await handleMcpJsonRpc(driver, req);
      if (reply !== null) {
        process.stdout.write(JSON.stringify(reply) + '\n');
      }
    } catch (err: any) {
      process.stdout.write(
        JSON.stringify({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: err?.message ?? 'Parse error' },
        }) + '\n',
      );
    }
  });
}
