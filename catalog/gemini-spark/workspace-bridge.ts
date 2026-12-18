import type { PamPluginDriver } from '../../src/driver-sdk.ts';
import { IntegrityLevel, MemoryTier } from '@let-them-talk/proto';

export interface WorkspaceEventSummary {
  eventId: string;
  title: string;
  source: 'gmail' | 'calendar' | 'drive' | 'docs' | 'sheets';
  sourceUri: string;
  summaryText: string;
  namespace?: string;
}

/**
 * Bridges trusted Google Workspace telemetry from Gemini Spark into Know-Mesh
 * Shared Memory at INTEGRITY_TRUSTED_CONNECTOR ceiling.
 */
export class GeminiWorkspaceBridge {
  driver: PamPluginDriver;
  defaultNamespace: string;

  constructor(driver: PamPluginDriver, defaultNamespace = 'workspace:primary') {
    this.driver = driver;
    this.defaultNamespace = defaultNamespace;
  }

  async syncWorkspaceFact(event: WorkspaceEventSummary): Promise<any> {
    return this.driver.putMemory({
      tier: MemoryTier.CANONICAL,
      canonical: {
        namespace: event.namespace || this.defaultNamespace,
        entity_id: `gws:${event.source}:${event.eventId}`,
        attribute_slot: 'summary',
      },
      valueText: `${event.title}: ${event.summaryText}`,
      declaredIntegrity: IntegrityLevel.TRUSTED_CONNECTOR,
      sourceUri: event.sourceUri,
    });
  }

  async fetchWorkspaceContext(query: string, namespace?: string): Promise<any> {
    return this.driver.queryMemory({
      namespace: namespace || this.defaultNamespace,
      ftsQuery: query,
      tiers: [MemoryTier.CANONICAL, MemoryTier.EPISODIC],
      minIntegrity: IntegrityLevel.AGENT_INFERRED,
      limit: 10,
    });
  }
}
