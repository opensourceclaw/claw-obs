/**
 * claw-obs v2.0.0 — OpenClaw Plugin Entry Point
 *
 * Standardized OpenClaw Plugin interface for Observation Module.
 */

import { ObservationCapability } from "../src/capability/index";
import type {
  IObservationCapability,
  ObserveContext,
  MetricsFilter,
  MetricsResult,
} from "../src/capability/index";

// ── Plugin Interface Types ──────────────────────────────────────────────

export interface OpenClawPlugin {
  id: string;
  version: string;
  kind: string;
  initialize(config: PluginConfig): Promise<void>;
  shutdown(): Promise<void>;
}

export interface PluginConfig {
  enabled?: boolean;
  tracingEnabled?: boolean;
  metricsEnabled?: boolean;
}

// ── ObservationPlugin Implementation ────────────────────────────────────

export class ObservationPlugin implements OpenClawPlugin {
  readonly id = "claw-obs";
  readonly version = "2.0.0";
  readonly kind = "observation";

  private config: PluginConfig = {};
  private capability: IObservationCapability;
  private initialized = false;

  constructor() {
    this.capability = new ObservationCapability();
  }

  async initialize(config: PluginConfig): Promise<void> {
    this.config = {
      enabled: config.enabled ?? true,
      tracingEnabled: config.tracingEnabled ?? true,
      metricsEnabled: config.metricsEnabled ?? true,
    };
    this.initialized = true;
  }

  async shutdown(): Promise<void> {
    this.initialized = false;
  }

  async observe(context: ObserveContext): Promise<void> {
    this.ensureInit();
    return this.capability.observe(context);
  }

  async getMetrics(filter?: MetricsFilter): Promise<MetricsResult> {
    this.ensureInit();
    return this.capability.getMetrics(filter);
  }

  private ensureInit(): void {
    if (!this.initialized) {
      throw new Error("ObservationPlugin not initialized. Call initialize() first.");
    }
  }
}

// ── OpenClaw Plugin Registration ────────────────────────────────────────

export function register(api: any): void {
  const plugin = new ObservationPlugin();

  api.registerPlugin({
    id: plugin.id,
    version: plugin.version,
    kind: plugin.kind,
  });

  api.registerTool({
    name: "obs_collect_metrics",
    description: "Collect observation metrics",
    inputSchema: {
      type: "object",
      properties: {
        filter: { type: "object" },
      },
    },
    execute: async (params: any) => {
      const result = await plugin.getMetrics(params.filter);
      return { content: JSON.stringify(result) };
    },
  });
}

export async function activate(context: any): Promise<void> {
  // Activation logic if needed
}

export default ObservationPlugin;
