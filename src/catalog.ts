import fs from 'node:fs';
import {
  CapabilityPillar,
  ConfidentialityMask,
  EffectClass,
  FeatureFlags,
  IntegrityLevel,
} from '@let-them-talk/proto';
import type { PluginDriverConfig } from './driver-sdk.ts';
import { PamPluginDriver } from './driver-sdk.ts';

export type OfficialPluginId =
  | 'claude-duet'
  | 'chatgpt-dots'
  | 'gemini-spark'
  | 'grok-bot'
  | 'meta-muse'
  | 'muse-spark';

export interface PluginProfile {
  pluginId: string;
  displayName: string;
  vendor: string;
  ingressPath: string;
  supportsYield: boolean;
  maxConcurrency: number;
  sourceIntegrityCeiling: any;
  allowedNamespaces: string[];
  pillars: PluginDriverConfig['pillars'];
}

export interface OfficialPluginProfile extends PluginProfile {
  pluginId: OfficialPluginId;
}

export const OFFICIAL_PLUGIN_CATALOG: Record<OfficialPluginId, OfficialPluginProfile> = {
  'claude-duet': {
    pluginId: 'claude-duet',
    displayName: 'Claude Duet',
    vendor: 'Anthropic',
    ingressPath: '/ingress/claude-duet/mcp',
    supportsYield: true,
    maxConcurrency: 4,
    sourceIntegrityCeiling: IntegrityLevel.AGENT_INFERRED,
    allowedNamespaces: ['global', 'project:*', 'repo:*'],
    pillars: [
      {
        pillar: CapabilityPillar.CODING,
        supported_features_mask: FeatureFlags.GIT_PR_CODE | FeatureFlags.SANDBOX_SHELL | FeatureFlags.WEB_BROWSER_VM,
        prior_weight: 0.97,
        max_sink_effect: EffectClass.PRIVILEGED_EXEC,
        allowed_egress_conf_mask:
          ConfidentialityMask.WORKSPACE_INTERNAL | ConfidentialityMask.USER_PRIVATE | ConfidentialityMask.SENSITIVE_LOCAL,
      },
      {
        pillar: CapabilityPillar.MEMORY,
        supported_features_mask: FeatureFlags.MEMORY_GRAPH,
        prior_weight: 0.92,
        max_sink_effect: EffectClass.MEMORY_WRITE,
        allowed_egress_conf_mask: ConfidentialityMask.WORKSPACE_INTERNAL | ConfidentialityMask.USER_PRIVATE,
      },
      {
        pillar: CapabilityPillar.RESEARCH,
        supported_features_mask: FeatureFlags.WEB_BROWSER_VM,
        prior_weight: 0.88,
        max_sink_effect: EffectClass.READ_ONLY,
        allowed_egress_conf_mask: ConfidentialityMask.WORKSPACE_INTERNAL,
      },
    ],
  },
  'chatgpt-dots': {
    pluginId: 'chatgpt-dots',
    displayName: 'ChatGPT / OpenAI Dots',
    vendor: 'OpenAI',
    ingressPath: '/ingress/chatgpt-dots/mcp',
    supportsYield: true,
    maxConcurrency: 4,
    sourceIntegrityCeiling: IntegrityLevel.AGENT_INFERRED,
    allowedNamespaces: ['global', 'project:*'],
    pillars: [
      {
        pillar: CapabilityPillar.RESEARCH,
        supported_features_mask: FeatureFlags.WEB_BROWSER_VM,
        prior_weight: 0.91,
        max_sink_effect: EffectClass.READ_ONLY,
        allowed_egress_conf_mask: ConfidentialityMask.WORKSPACE_INTERNAL,
      },
      {
        pillar: CapabilityPillar.TASKS,
        supported_features_mask: FeatureFlags.WEB_BROWSER_VM,
        prior_weight: 0.85,
        max_sink_effect: EffectClass.EXTERNAL_MUTATION,
        allowed_egress_conf_mask: ConfidentialityMask.WORKSPACE_INTERNAL,
      },
      {
        pillar: CapabilityPillar.CONTENT,
        supported_features_mask: FeatureFlags.NONE,
        prior_weight: 0.80,
        max_sink_effect: EffectClass.MEMORY_WRITE,
        allowed_egress_conf_mask: ConfidentialityMask.PUBLIC | ConfidentialityMask.WORKSPACE_INTERNAL,
      },
    ],
  },
  'gemini-spark': {
    pluginId: 'gemini-spark',
    displayName: 'Gemini Spark (Tasks in Gemini)',
    vendor: 'Google',
    ingressPath: '/ingress/gemini-spark/mcp',
    supportsYield: true,
    maxConcurrency: 4,
    sourceIntegrityCeiling: IntegrityLevel.TRUSTED_CONNECTOR,
    allowedNamespaces: ['global', 'project:*', 'workspace:*'],
    pillars: [
      {
        pillar: CapabilityPillar.TASKS,
        supported_features_mask: FeatureFlags.GOOGLE_WORKSPACE,
        prior_weight: 0.96,
        max_sink_effect: EffectClass.EXTERNAL_MUTATION,
        allowed_egress_conf_mask: ConfidentialityMask.WORKSPACE_INTERNAL | ConfidentialityMask.USER_PRIVATE,
      },
      {
        pillar: CapabilityPillar.RESEARCH,
        supported_features_mask: FeatureFlags.GOOGLE_WORKSPACE,
        prior_weight: 0.83,
        max_sink_effect: EffectClass.READ_ONLY,
        allowed_egress_conf_mask: ConfidentialityMask.WORKSPACE_INTERNAL,
      },
    ],
  },
  'grok-bot': {
    pluginId: 'grok-bot',
    displayName: 'Grok Bot',
    vendor: 'xAI',
    ingressPath: '/ingress/grok-bot/mcp',
    supportsYield: true,
    maxConcurrency: 4,
    // Live X/web ingestion is strictly capped at UNTRUSTED_EXTERNAL to defeat Confused Deputy attacks!
    sourceIntegrityCeiling: IntegrityLevel.UNTRUSTED_EXTERNAL,
    allowedNamespaces: ['global', 'project:*'],
    pillars: [
      {
        pillar: CapabilityPillar.RESEARCH,
        supported_features_mask: FeatureFlags.X_REALTIME | FeatureFlags.WEB_BROWSER_VM,
        prior_weight: 0.96,
        max_sink_effect: EffectClass.READ_ONLY,
        allowed_egress_conf_mask: ConfidentialityMask.PUBLIC | ConfidentialityMask.WORKSPACE_INTERNAL,
      },
      {
        pillar: CapabilityPillar.TASKS,
        supported_features_mask: FeatureFlags.WEB_BROWSER_VM,
        prior_weight: 0.74,
        max_sink_effect: EffectClass.READ_ONLY,
        allowed_egress_conf_mask: ConfidentialityMask.PUBLIC,
      },
    ],
  },
  'meta-muse': {
    pluginId: 'meta-muse',
    displayName: 'Meta Muse',
    vendor: 'Meta',
    ingressPath: '/ingress/meta-muse/mcp',
    supportsYield: true,
    maxConcurrency: 3,
    sourceIntegrityCeiling: IntegrityLevel.AGENT_INFERRED,
    allowedNamespaces: ['global', 'project:*', 'social:*'],
    pillars: [
      {
        pillar: CapabilityPillar.CONTENT,
        supported_features_mask:
          FeatureFlags.INSTAGRAM_REELS | FeatureFlags.WHATSAPP_NATIVE | FeatureFlags.THREADS_SOCIAL | FeatureFlags.VISUAL_COT,
        prior_weight: 0.96,
        max_sink_effect: EffectClass.EXTERNAL_MUTATION,
        allowed_egress_conf_mask: ConfidentialityMask.PUBLIC | ConfidentialityMask.WORKSPACE_INTERNAL,
      },
    ],
  },
  'muse-spark': {
    pluginId: 'muse-spark',
    displayName: 'Muse Spark',
    vendor: 'Meta',
    ingressPath: '/ingress/muse-spark/mcp',
    supportsYield: true,
    maxConcurrency: 4,
    sourceIntegrityCeiling: IntegrityLevel.AGENT_INFERRED,
    allowedNamespaces: ['global', 'project:*', 'social:*'],
    pillars: [
      {
        pillar: CapabilityPillar.CONTENT,
        supported_features_mask: FeatureFlags.VISUAL_COT,
        prior_weight: 0.91,
        max_sink_effect: EffectClass.MEMORY_WRITE,
        allowed_egress_conf_mask: ConfidentialityMask.PUBLIC | ConfidentialityMask.WORKSPACE_INTERNAL,
      },
      {
        pillar: CapabilityPillar.CODING,
        supported_features_mask: FeatureFlags.GIT_PR_CODE,
        prior_weight: 0.86,
        max_sink_effect: EffectClass.MEMORY_WRITE,
        allowed_egress_conf_mask: ConfidentialityMask.WORKSPACE_INTERNAL,
      },
    ],
  },
};

/**
 * Loads the built-in 6-agent catalog merged with optional user-supplied custom plugins
 * from PAM_PLUGINS_CONFIG (or explicit customConfigPath) so operators can add/override
 * agents without editing TypeScript source files.
 */
export function loadPluginCatalog(customConfigPath?: string): Record<string, PluginProfile> {
  const merged: Record<string, PluginProfile> = {};
  for (const [id, profile] of Object.entries(OFFICIAL_PLUGIN_CATALOG)) {
    merged[id] = {
      ...profile,
      allowedNamespaces: [...profile.allowedNamespaces],
      pillars: profile.pillars.map((p) => ({ ...p })),
    };
  }

  const filePath = (customConfigPath ?? process.env.PAM_PLUGINS_CONFIG ?? '').trim();
  if (!filePath || !fs.existsSync(filePath)) return merged;

  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const list: any[] = Array.isArray(raw) ? raw : Array.isArray(raw?.plugins) ? raw.plugins : Object.values(raw || {});
  for (const item of list) {
    if (!item || typeof item.pluginId !== 'string' || !item.pluginId.trim()) continue;
    const id = item.pluginId.trim();
    const base = merged[id];
    merged[id] = {
      pluginId: id,
      displayName: item.displayName || base?.displayName || id,
      vendor: item.vendor || base?.vendor || 'Custom',
      ingressPath: item.ingressPath || base?.ingressPath || `/ingress/${id}/mcp`,
      supportsYield: item.supportsYield ?? base?.supportsYield ?? true,
      maxConcurrency: Number(item.maxConcurrency ?? base?.maxConcurrency ?? 4),
      sourceIntegrityCeiling: item.sourceIntegrityCeiling || base?.sourceIntegrityCeiling || IntegrityLevel.AGENT_INFERRED,
      allowedNamespaces: Array.isArray(item.allowedNamespaces)
        ? item.allowedNamespaces
        : base?.allowedNamespaces ?? ['global', 'project:*'],
      pillars: Array.isArray(item.pillars) ? item.pillars : base?.pillars ?? [],
    };
  }
  return merged;
}

export function createPluginDriver(
  profile: PluginProfile,
  opts: {
    serverAddress: string;
    authToken?: string;
    supportsLocalCas?: boolean;
    supportsYield?: boolean;
    maxConcurrency?: number;
  },
): PamPluginDriver {
  return new PamPluginDriver({
    pluginId: profile.pluginId,
    serverAddress: opts.serverAddress,
    authToken: opts.authToken,
    supportsLocalCas: opts.supportsLocalCas ?? false,
    supportsYield: opts.supportsYield ?? profile.supportsYield,
    maxConcurrency: opts.maxConcurrency ?? profile.maxConcurrency,
    sourceIntegrityCeiling: profile.sourceIntegrityCeiling,
    pillars: profile.pillars,
    allowedNamespaces: profile.allowedNamespaces,
  });
}

export function createOfficialPluginDriver(
  pluginId: OfficialPluginId,
  opts: {
    serverAddress: string;
    authToken?: string;
    supportsLocalCas?: boolean;
    supportsYield?: boolean;
    maxConcurrency?: number;
  },
): PamPluginDriver {
  const profile = OFFICIAL_PLUGIN_CATALOG[pluginId];
  return createPluginDriver(profile, opts);
}
