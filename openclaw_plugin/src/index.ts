import { AgentTracer, TokenCounter, CostTracker, KVCacheMonitor, LatencyTracker, AnomalyDetector, EventBus } from 'claw-obs';
import type { SpanKind } from 'claw-obs';

interface ObsConfig {
  kvCacheEnabled?: boolean;
  costTrackingEnabled?: boolean;
  latencyTrackingEnabled?: boolean;
  anomalyDetectionEnabled?: boolean;
  agentTracingEnabled?: boolean;
}

class ClawObsPlugin {
  bus = new EventBus();
  tracer = new AgentTracer();
  tokenCounter = new TokenCounter();
  costTracker = new CostTracker();
  kvMonitor = new KVCacheMonitor();
  latencyTracker = new LatencyTracker();
  anomalyDetector = new AnomalyDetector();
  config: ObsConfig;

  constructor(config: ObsConfig = {}) {
    this.config = {
      kvCacheEnabled: true, costTrackingEnabled: true,
      latencyTrackingEnabled: true, anomalyDetectionEnabled: true,
      agentTracingEnabled: true, ...config,
    };
  }

  startAgentTrace(name: string, kind: SpanKind = 'agent') {
    if (!this.config.agentTracingEnabled) return null;
    return this.tracer.startSpan(name, kind);
  }

  endAgentTrace(spanId: string, status?: string) {
    if (!this.config.agentTracingEnabled) return null;
    return this.tracer.endSpan(spanId, status as any);
  }

  recordTokens(prompt: number, completion: number, model?: string) {
    this.tokenCounter.record(prompt, completion);
    if (this.config.costTrackingEnabled && model)
      this.costTracker.record(model, prompt, completion);
  }

  recordKVSnapshot(total: number, cache: number, layers: number[]) {
    if (this.config.kvCacheEnabled)
      this.kvMonitor.snapshot({ totalTokens: total, cacheTokens: cache, layerUtilization: layers });
  }

  recordLatency(ms: number) {
    if (this.config.latencyTrackingEnabled) this.latencyTracker.record(ms);
    if (this.config.anomalyDetectionEnabled) {
      const s = this.latencyTracker.stats();
      this.anomalyDetector.checkLatencyAnomaly(ms, s.avg);
    }
  }

  getReport() {
    const lt = this.latencyTracker.stats();
    return {
      tokens: this.tokenCounter.totals,
      costs: this.costTracker.totals,
      kvCache: { hitRate: this.kvMonitor.averageHitRate(), layer: this.kvMonitor.layerSummary() },
      latency: lt,
      tracing: { active: this.tracer.activeCount },
      anomalies: { recent: this.anomalyDetector.recent(5), critical: this.anomalyDetector.criticalCount },
    };
  }
}

const plugin = {
  id: 'claw-obs',
  name: 'Claw Observability',
  version: '1.0.0',
  kind: 'observability' as const,
  register(api: any) {
    const cfg = api.pluginConfig || {};
    const obs = new ClawObsPlugin(cfg);

    api.registerTool((_ctx: any) => ({
      name: 'obs_report',
      description: 'Get observability report: tokens, costs, KV-cache hit rate, latency, anomalies',
      parameters: { type: 'object', properties: {}, required: [] },
      execute: async () => obs.getReport(),
    }), { names: ['obs_report'] });

    api.registerTool((_ctx: any) => ({
      name: 'obs_trace_start',
      description: 'Start an agent trace span',
      parameters: {
        type: 'object',
        properties: { name: { type: 'string' }, kind: { type: 'string', default: 'agent' } },
        required: ['name'],
      },
      execute: async (_id: string, p: any) => obs.startAgentTrace(p.name, p.kind),
    }), { names: ['obs_trace_start'] });

    // Hook into agent lifecycle
    api.on('agent_turn_prepare', async (event: any) => {
      if (cfg.agentTracingEnabled) obs.bus.emit('agent:prepare', event);
    });
    api.on('agent_end', async (event: any) => {
      if (event?.usage) {
        obs.recordTokens(event.usage.input || 0, event.usage.output || 0, event?.model);
        obs.recordKVSnapshot(event.usage.total || 0, event.usage.cacheRead || 0, []);
      }
      if (event?.durationMs) obs.recordLatency(event.durationMs);
      obs.bus.emit('agent:end', event);
    });

    api.logger.info('[claw-obs] v1.0.0 initialized');
  },
};

export default plugin;
