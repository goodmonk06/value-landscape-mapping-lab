import { logger } from './logger';

interface MetricLabels {
  [key: string]: string | number;
}

class MetricsService {
  private counters: Map<string, number> = new Map();
  private histograms: Map<string, number[]> = new Map();

  recordCounter(name: string, labels: MetricLabels = {}, value: number = 1): void {
    const key = this.buildKey(name, labels);
    const current = this.counters.get(key) || 0;
    this.counters.set(key, current + value);

    logger.debug({ metric: name, labels, value, total: current + value }, 'Counter recorded');
  }

  recordHistogram(name: string, labels: MetricLabels = {}, value: number): void {
    const key = this.buildKey(name, labels);
    const values = this.histograms.get(key) || [];
    values.push(value);
    this.histograms.set(key, values);

    logger.debug({ metric: name, labels, value }, 'Histogram recorded');
  }

  recordTiming(name: string, labels: MetricLabels = {}, durationMs: number): void {
    this.recordHistogram(`${name}_duration_ms`, labels, durationMs);
  }

  getCounter(name: string, labels: MetricLabels = {}): number {
    const key = this.buildKey(name, labels);
    return this.counters.get(key) || 0;
  }

  getHistogramStats(name: string, labels: MetricLabels = {}) {
    const key = this.buildKey(name, labels);
    const values = this.histograms.get(key) || [];

    if (values.length === 0) {
      return { count: 0, min: 0, max: 0, avg: 0, p50: 0, p95: 0, p99: 0 };
    }

    const sorted = [...values].sort((a, b) => a - b);
    const sum = sorted.reduce((acc, val) => acc + val, 0);

    return {
      count: values.length,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      avg: sum / values.length,
      p50: this.percentile(sorted, 0.5),
      p95: this.percentile(sorted, 0.95),
      p99: this.percentile(sorted, 0.99),
    };
  }

  reset(): void {
    this.counters.clear();
    this.histograms.clear();
  }

  private buildKey(name: string, labels: MetricLabels): string {
    const labelPairs = Object.entries(labels)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join(',');
    return labelPairs ? `${name}{${labelPairs}}` : name;
  }

  private percentile(sorted: number[], p: number): number {
    const index = Math.ceil(sorted.length * p) - 1;
    return sorted[Math.max(0, index)];
  }
}

export const metrics = new MetricsService();

// Helper to time async functions
export async function timed<T>(
  name: string,
  labels: MetricLabels,
  fn: () => Promise<T>
): Promise<T> {
  const start = Date.now();
  try {
    const result = await fn();
    const duration = Date.now() - start;
    metrics.recordTiming(name, labels, duration);
    return result;
  } catch (error) {
    const duration = Date.now() - start;
    metrics.recordTiming(name, { ...labels, status: 'error' }, duration);
    throw error;
  }
}
