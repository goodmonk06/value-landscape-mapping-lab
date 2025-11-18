import { PCA } from 'ml-pca';
import { Matrix } from 'ml-matrix';

interface DataPoint {
  memberId: string;
  vector: number[];
}

interface ProjectionResult {
  coordinates: Record<string, number[]>;
  metadata: {
    technique: string;
    dimensions: number;
    explainedVariance?: number[];
    totalExplainedVariance?: number;
  };
}

export class ProjectionService {
  /**
   * Project high-dimensional member value vectors into 2D or 3D space
   */
  project(
    data: DataPoint[],
    technique: 'pca' | 'tsne' | 'umap' | 'mock',
    dimensions: number = 2
  ): ProjectionResult {
    if (data.length === 0) {
      throw new Error('Cannot project empty data');
    }

    switch (technique) {
      case 'pca':
        return this.projectPCA(data, dimensions);
      case 'mock':
        return this.projectMock(data, dimensions);
      case 'tsne':
      case 'umap':
        // For now, fall back to mock - these require additional libraries
        console.warn(`${technique} not yet implemented, using mock projection`);
        return this.projectMock(data, dimensions);
      default:
        throw new Error(`Unknown projection technique: ${technique}`);
    }
  }

  /**
   * Principal Component Analysis projection
   */
  private projectPCA(data: DataPoint[], dimensions: number): ProjectionResult {
    // Extract vectors and member IDs
    const memberIds = data.map(d => d.memberId);
    const vectors = data.map(d => d.vector);

    // Create matrix
    const matrix = new Matrix(vectors);

    // Compute PCA
    const pca = new PCA(matrix, { center: true, scale: false });

    // Get projected coordinates
    const projected = pca.predict(matrix, { nComponents: dimensions });

    // Build coordinates object
    const coordinates: Record<string, number[]> = {};
    for (let i = 0; i < memberIds.length; i++) {
      const coords: number[] = [];
      for (let j = 0; j < dimensions; j++) {
        coords.push(projected.get(i, j));
      }
      coordinates[memberIds[i]] = coords;
    }

    // Calculate explained variance
    const explainedVariance = pca.getExplainedVariance();
    const totalExplainedVariance = explainedVariance
      .slice(0, dimensions)
      .reduce((sum, val) => sum + val, 0);

    return {
      coordinates,
      metadata: {
        technique: 'pca',
        dimensions,
        explainedVariance: explainedVariance.slice(0, dimensions),
        totalExplainedVariance,
      },
    };
  }

  /**
   * Mock projection - generates random coordinates for testing
   * Uses a seeded random approach based on member ID for consistency
   */
  private projectMock(data: DataPoint[], dimensions: number): ProjectionResult {
    const coordinates: Record<string, number[]> = {};

    for (const point of data) {
      // Simple hash function for seeding
      let hash = 0;
      for (let i = 0; i < point.memberId.length; i++) {
        hash = (hash << 5) - hash + point.memberId.charCodeAt(i);
        hash = hash & hash;
      }

      // Generate deterministic random coordinates
      const coords: number[] = [];
      for (let i = 0; i < dimensions; i++) {
        // Simple LCG random number generator with seed
        const a = 1664525;
        const c = 1013904223;
        const m = Math.pow(2, 32);
        hash = (a * hash + c + i * 1000) % m;
        coords.push((hash / m) * 10 - 5); // Range: -5 to 5
      }

      coordinates[point.memberId] = coords;
    }

    return {
      coordinates,
      metadata: {
        technique: 'mock',
        dimensions,
      },
    };
  }
}
