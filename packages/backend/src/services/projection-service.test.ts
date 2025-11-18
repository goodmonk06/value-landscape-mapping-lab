import { describe, it, expect } from 'vitest';
import { ProjectionService } from './projection-service';

describe('ProjectionService', () => {
  const service = new ProjectionService();

  const sampleData = [
    { memberId: 'alice', vector: [9, 8, 7, 5, 9, 8] },
    { memberId: 'bob', vector: [3, 9, 4, 9, 5, 6] },
    { memberId: 'charlie', vector: [7, 5, 9, 4, 8, 9] },
    { memberId: 'diana', vector: [8, 7, 8, 6, 9, 7] },
  ];

  describe('PCA projection', () => {
    it('should project data to 2D', () => {
      const result = service.project(sampleData, 'pca', 2);

      expect(result.coordinates).toBeDefined();
      expect(Object.keys(result.coordinates)).toHaveLength(4);
      expect(result.coordinates.alice).toHaveLength(2);
      expect(result.metadata.technique).toBe('pca');
      expect(result.metadata.dimensions).toBe(2);
    });

    it('should include explained variance in metadata', () => {
      const result = service.project(sampleData, 'pca', 2);

      expect(result.metadata.explainedVariance).toBeDefined();
      expect(result.metadata.explainedVariance).toHaveLength(2);
      expect(result.metadata.totalExplainedVariance).toBeGreaterThan(0);
      expect(result.metadata.totalExplainedVariance).toBeLessThanOrEqual(1);
    });

    it('should project data to 3D', () => {
      const result = service.project(sampleData, 'pca', 3);

      expect(result.coordinates.alice).toHaveLength(3);
      expect(result.metadata.dimensions).toBe(3);
      expect(result.metadata.explainedVariance).toHaveLength(3);
    });
  });

  describe('Mock projection', () => {
    it('should generate deterministic mock coordinates', () => {
      const result1 = service.project(sampleData, 'mock', 2);
      const result2 = service.project(sampleData, 'mock', 2);

      expect(result1.coordinates.alice).toEqual(result2.coordinates.alice);
      expect(result1.metadata.technique).toBe('mock');
    });

    it('should generate different coordinates for different members', () => {
      const result = service.project(sampleData, 'mock', 2);

      expect(result.coordinates.alice).not.toEqual(result.coordinates.bob);
      expect(result.coordinates.charlie).not.toEqual(result.coordinates.diana);
    });

    it('should work with 3D', () => {
      const result = service.project(sampleData, 'mock', 3);

      expect(result.coordinates.alice).toHaveLength(3);
      expect(result.metadata.dimensions).toBe(3);
    });
  });

  describe('Error handling', () => {
    it('should throw error for empty data', () => {
      expect(() => service.project([], 'pca', 2)).toThrow('Cannot project empty data');
    });
  });
});
