import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { cleanDatabase, createTestDimension, testPrisma } from '../lib/test-helpers';

describe('Dimensions Domain Logic', () => {
  const testCommunityId = 'test-community';

  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await testPrisma.$disconnect();
  });

  describe('Creating dimensions', () => {
    it('should create a dimension with valid data', async () => {
      const dimension = await createTestDimension(testCommunityId, {
        key: 'sustainability',
        name: 'Environmental Sustainability',
        descriptionMarkdown: '# Sustainability\nHow much you value the environment',
      });

      expect(dimension).toBeDefined();
      expect(dimension.key).toBe('sustainability');
      expect(dimension.communityId).toBe(testCommunityId);
    });

    it('should enforce unique key per community', async () => {
      await createTestDimension(testCommunityId, { key: 'innovation' });

      await expect(
        createTestDimension(testCommunityId, { key: 'innovation' })
      ).rejects.toThrow();
    });

    it('should allow same key in different communities', async () => {
      await createTestDimension('community-1', { key: 'innovation' });
      const dim2 = await createTestDimension('community-2', { key: 'innovation' });

      expect(dim2).toBeDefined();
      expect(dim2.communityId).toBe('community-2');
    });
  });

  describe('Listing dimensions', () => {
    it('should list dimensions for a community', async () => {
      await createTestDimension(testCommunityId, { key: 'dim1' });
      await createTestDimension(testCommunityId, { key: 'dim2' });
      await createTestDimension('other-community', { key: 'dim3' });

      const dimensions = await testPrisma.valueDimension.findMany({
        where: { communityId: testCommunityId },
      });

      expect(dimensions).toHaveLength(2);
      expect(dimensions.map(d => d.key).sort()).toEqual(['dim1', 'dim2']);
    });
  });
});
