import { OutcomeCode } from '@let-them-talk/proto';
import { createOfficialPluginDriver } from '../../src/catalog.ts';

const PLUGIN_ID = 'grok-bot' as const;

async function main(): Promise<void> {
  const serverAddress = process.env.PAM_SERVER_ADDR || '127.0.0.1:50051';
  const authToken = process.env.PAM_SHARED_SECRET || process.env.PAM_DEFAULT_DEV_SECRET || 'ltt-dev-secret';
  const supportsLocalCas = process.env.PAM_LOCAL_CAS === '1';

  const driver = createOfficialPluginDriver(PLUGIN_ID, {
    serverAddress,
    authToken,
    supportsLocalCas,
  });

  if (process.env.PAM_INBOX_ONLY !== '1') {
    driver.onTask(async (ctx) => {
      ctx.progress('running', `Grok Bot executing ${ctx.dispatch.pillar} task ${ctx.dispatch.node_id}`);
      const summary = `Grok Bot completed: ${ctx.dispatch.instruction.slice(0, 120)}`;
      const body = JSON.stringify(
        {
          plugin_id: PLUGIN_ID,
          graph_id: ctx.dispatch.graph_id,
          node_id: ctx.dispatch.node_id,
          pillar: ctx.dispatch.pillar,
          instruction: ctx.dispatch.instruction,
          integrity_ceiling: 'INTEGRITY_UNTRUSTED_EXTERNAL',
          status: 'completed',
        },
        null,
        2,
      );
      const output = await ctx.putArtifact(body, 'application/json', summary);
      return { outcome: OutcomeCode.SUCCEEDED, output, detail: summary };
    });
  }

  const shutdown = async (signal: string): Promise<void> => {
    console.log(`[${PLUGIN_ID}] received ${signal}, disconnecting gracefully...`);
    await driver.disconnect();
    process.exit(0);
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));

  const session = await driver.connect();
  console.log(
    `[${PLUGIN_ID}] connected to ${serverAddress} (session=${session.sessionId}, epoch=${session.leaseEpoch})`,
  );
}

main().catch((err) => {
  console.error(`[${PLUGIN_ID}] fatal driver error:`, err);
  process.exit(1);
});
