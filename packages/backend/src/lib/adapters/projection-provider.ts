/**
 * Projection Provider Interface
 * Allows pluggable dimensionality reduction algorithms
 */

export interface ProjectionResult {
  coordinates: Record<string, number[]>;
  metadata: Record<string, unknown>;
}

export interface ProjectionParams {
  dimensions?: number;
  perplexity?: number; // for t-SNE
  neighbors?: number; // for UMAP
  [key: string]: unknown;
}

export interface IProjectionProvider {
  readonly name: string;
  readonly supportedDimensions: number[];

  project(
    data: Array<{ memberId: string; vector: number[] }>,
    params: ProjectionParams
  ): Promise<ProjectionResult> | ProjectionResult;

  validate(params: ProjectionParams): boolean;
}

// Registry for projection providers
class ProjectionProviderRegistry {
  private providers: Map<string, IProjectionProvider> = new Map();

  register(technique: string, provider: IProjectionProvider): void {
    this.providers.set(technique, provider);
  }

  get(technique: string): IProjectionProvider | undefined {
    return this.providers.get(technique);
  }

  list(): string[] {
    return Array.from(this.providers.keys());
  }
}

export const projectionRegistry = new ProjectionProviderRegistry();
