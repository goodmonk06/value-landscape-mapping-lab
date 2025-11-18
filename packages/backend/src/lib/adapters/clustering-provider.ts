/**
 * Clustering Provider Interface
 * Allows pluggable clustering algorithms
 */

export interface Cluster {
  id: string;
  memberIds: string[];
  centroid?: number[];
  metadata: Record<string, unknown>;
}

export interface ClusteringResult {
  clusters: Cluster[];
  metadata: {
    algorithm: string;
    silhouetteScore?: number;
    [key: string]: unknown;
  };
}

export interface ClusteringParams {
  k?: number; // for K-means
  eps?: number; // for DBSCAN
  minPoints?: number; // for DBSCAN
  [key: string]: unknown;
}

export interface IClusteringProvider {
  readonly name: string;

  cluster(
    coordinates: Record<string, number[]>,
    params: ClusteringParams
  ): Promise<ClusteringResult> | ClusteringResult;

  validate(params: ClusteringParams): boolean;
}

// Registry for clustering providers
class ClusteringProviderRegistry {
  private providers: Map<string, IClusteringProvider> = new Map();

  register(algorithm: string, provider: IClusteringProvider): void {
    this.providers.set(algorithm, provider);
  }

  get(algorithm: string): IClusteringProvider | undefined {
    return this.providers.get(algorithm);
  }

  list(): string[] {
    return Array.from(this.providers.keys());
  }
}

export const clusteringRegistry = new ClusteringProviderRegistry();
