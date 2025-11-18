import {
  IClusteringProvider,
  ClusteringResult,
  ClusteringParams,
  Cluster,
} from '../lib/adapters/clustering-provider';

/**
 * K-Means Clustering Implementation
 */
export class KMeansProvider implements IClusteringProvider {
  readonly name = 'kmeans';

  validate(params: ClusteringParams): boolean {
    return typeof params.k === 'number' && params.k > 0;
  }

  cluster(
    coordinates: Record<string, number[]>,
    params: ClusteringParams
  ): ClusteringResult {
    const k = params.k || 3;
    const maxIterations = params.maxIterations as number | undefined || 100;

    const memberIds = Object.keys(coordinates);
    const points = memberIds.map((id) => coordinates[id]);

    if (points.length < k) {
      throw new Error(`Cannot create ${k} clusters with only ${points.length} points`);
    }

    // Initialize centroids using k-means++
    const centroids = this.initializeCentroids(points, k);

    // Iterate until convergence
    let assignments = new Array(points.length).fill(0);
    let iterations = 0;

    while (iterations < maxIterations) {
      // Assign points to nearest centroid
      const newAssignments = points.map((point) =>
        this.findNearestCentroid(point, centroids)
      );

      // Check for convergence
      if (this.arraysEqual(assignments, newAssignments)) {
        break;
      }

      assignments = newAssignments;

      // Update centroids
      for (let i = 0; i < k; i++) {
        const clusterPoints = points.filter((_, idx) => assignments[idx] === i);
        if (clusterPoints.length > 0) {
          centroids[i] = this.calculateCentroid(clusterPoints);
        }
      }

      iterations++;
    }

    // Build clusters
    const clusters: Cluster[] = [];
    for (let i = 0; i < k; i++) {
      const memberIdsInCluster = memberIds.filter((_, idx) => assignments[idx] === i);
      if (memberIdsInCluster.length > 0) {
        clusters.push({
          id: `cluster-${i}`,
          memberIds: memberIdsInCluster,
          centroid: centroids[i],
          metadata: {
            size: memberIdsInCluster.length,
          },
        });
      }
    }

    // Calculate silhouette score
    const silhouetteScore = this.calculateSilhouetteScore(
      points,
      assignments,
      centroids
    );

    return {
      clusters,
      metadata: {
        algorithm: 'kmeans',
        k,
        iterations,
        silhouetteScore,
      },
    };
  }

  private initializeCentroids(points: number[][], k: number): number[][] {
    const centroids: number[][] = [];

    // Choose first centroid randomly
    const firstIdx = Math.floor(Math.random() * points.length);
    centroids.push([...points[firstIdx]]);

    // Choose remaining centroids using k-means++
    for (let i = 1; i < k; i++) {
      const distances = points.map((point) => {
        const minDist = Math.min(
          ...centroids.map((centroid) => this.euclideanDistance(point, centroid))
        );
        return minDist * minDist;
      });

      const totalDist = distances.reduce((sum, d) => sum + d, 0);
      let threshold = Math.random() * totalDist;

      for (let j = 0; j < points.length; j++) {
        threshold -= distances[j];
        if (threshold <= 0) {
          centroids.push([...points[j]]);
          break;
        }
      }
    }

    return centroids;
  }

  private findNearestCentroid(point: number[], centroids: number[][]): number {
    let minDist = Infinity;
    let nearest = 0;

    for (let i = 0; i < centroids.length; i++) {
      const dist = this.euclideanDistance(point, centroids[i]);
      if (dist < minDist) {
        minDist = dist;
        nearest = i;
      }
    }

    return nearest;
  }

  private calculateCentroid(points: number[][]): number[] {
    if (points.length === 0) return [];

    const dimensions = points[0].length;
    const centroid = new Array(dimensions).fill(0);

    for (const point of points) {
      for (let i = 0; i < dimensions; i++) {
        centroid[i] += point[i];
      }
    }

    return centroid.map((sum) => sum / points.length);
  }

  private euclideanDistance(a: number[], b: number[]): number {
    let sum = 0;
    for (let i = 0; i < a.length; i++) {
      sum += (a[i] - b[i]) ** 2;
    }
    return Math.sqrt(sum);
  }

  private arraysEqual(a: number[], b: number[]): boolean {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  private calculateSilhouetteScore(
    points: number[][],
    assignments: number[],
    centroids: number[][]
  ): number {
    if (centroids.length <= 1) return 0;

    let totalScore = 0;

    for (let i = 0; i < points.length; i++) {
      const point = points[i];
      const cluster = assignments[i];

      // Calculate a(i): average distance to points in same cluster
      const sameClusterPoints = points.filter((_, idx) => assignments[idx] === cluster);
      const a =
        sameClusterPoints.reduce(
          (sum, p) => sum + this.euclideanDistance(point, p),
          0
        ) / Math.max(1, sameClusterPoints.length - 1);

      // Calculate b(i): min average distance to points in other clusters
      let minB = Infinity;
      for (let j = 0; j < centroids.length; j++) {
        if (j === cluster) continue;

        const otherClusterPoints = points.filter((_, idx) => assignments[idx] === j);
        if (otherClusterPoints.length === 0) continue;

        const b =
          otherClusterPoints.reduce(
            (sum, p) => sum + this.euclideanDistance(point, p),
            0
          ) / otherClusterPoints.length;

        minB = Math.min(minB, b);
      }

      const silhouette = (minB - a) / Math.max(a, minB);
      totalScore += silhouette;
    }

    return totalScore / points.length;
  }
}

/**
 * DBSCAN Clustering Implementation
 */
export class DBSCANProvider implements IClusteringProvider {
  readonly name = 'dbscan';

  validate(params: ClusteringParams): boolean {
    return (
      typeof params.eps === 'number' &&
      params.eps > 0 &&
      typeof params.minPoints === 'number' &&
      params.minPoints > 0
    );
  }

  cluster(
    coordinates: Record<string, number[]>,
    params: ClusteringParams
  ): ClusteringResult {
    const eps = params.eps || 0.5;
    const minPoints = params.minPoints || 3;

    const memberIds = Object.keys(coordinates);
    const points = memberIds.map((id) => coordinates[id]);

    const visited = new Set<number>();
    const clusters: number[][] = [];
    const noise: number[] = [];

    for (let i = 0; i < points.length; i++) {
      if (visited.has(i)) continue;

      visited.add(i);
      const neighbors = this.getNeighbors(points, i, eps);

      if (neighbors.length < minPoints) {
        noise.push(i);
      } else {
        const cluster: number[] = [];
        this.expandCluster(points, i, neighbors, cluster, visited, eps, minPoints);
        clusters.push(cluster);
      }
    }

    const result: Cluster[] = clusters.map((clusterIndices, idx) => ({
      id: `cluster-${idx}`,
      memberIds: clusterIndices.map((i) => memberIds[i]),
      centroid: this.calculateCentroid(clusterIndices.map((i) => points[i])),
      metadata: {
        size: clusterIndices.length,
      },
    }));

    if (noise.length > 0) {
      result.push({
        id: 'noise',
        memberIds: noise.map((i) => memberIds[i]),
        metadata: {
          size: noise.length,
          isNoise: true,
        },
      });
    }

    return {
      clusters: result,
      metadata: {
        algorithm: 'dbscan',
        eps,
        minPoints,
        clusterCount: clusters.length,
        noiseCount: noise.length,
      },
    };
  }

  private getNeighbors(points: number[][], idx: number, eps: number): number[] {
    const neighbors: number[] = [];
    const point = points[idx];

    for (let i = 0; i < points.length; i++) {
      if (this.euclideanDistance(point, points[i]) <= eps) {
        neighbors.push(i);
      }
    }

    return neighbors;
  }

  private expandCluster(
    points: number[][],
    idx: number,
    neighbors: number[],
    cluster: number[],
    visited: Set<number>,
    eps: number,
    minPoints: number
  ): void {
    cluster.push(idx);

    const queue = [...neighbors];

    while (queue.length > 0) {
      const current = queue.shift()!;

      if (!visited.has(current)) {
        visited.add(current);
        const currentNeighbors = this.getNeighbors(points, current, eps);

        if (currentNeighbors.length >= minPoints) {
          queue.push(...currentNeighbors);
        }
      }

      if (!cluster.includes(current)) {
        cluster.push(current);
      }
    }
  }

  private euclideanDistance(a: number[], b: number[]): number {
    let sum = 0;
    for (let i = 0; i < a.length; i++) {
      sum += (a[i] - b[i]) ** 2;
    }
    return Math.sqrt(sum);
  }

  private calculateCentroid(points: number[][]): number[] {
    if (points.length === 0) return [];

    const dimensions = points[0].length;
    const centroid = new Array(dimensions).fill(0);

    for (const point of points) {
      for (let i = 0; i < dimensions; i++) {
        centroid[i] += point[i];
      }
    }

    return centroid.map((sum) => sum / points.length);
  }
}
