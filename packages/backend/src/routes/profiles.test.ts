import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import {
  cleanDatabase,
  createTestDimension,
  createTestProfile,
  testPrisma,
} from '../lib/test-helpers';

describe('Member Profiles Domain Logic', () => {
  const testCommunityId = 'test-community';

  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await testPrisma.$disconnect();
  });

  describe('Creating profiles', () => {
    it('should create a profile with valid scores', async () => {
      await createTestDimension(testCommunityId, { key: 'sustainability' });
      await createTestDimension(testCommunityId, { key: 'innovation' });

      const profile = await createTestProfile(testCommunityId, 'alice', {
        sustainability: 9,
        innovation: 7,
      });

      expect(profile).toBeDefined();
      expect(profile.memberId).toBe('alice');
      expect(JSON.parse(profile.scoresJson)).toEqual({
        sustainability: 9,
        innovation: 7,
      });
    });

    it('should enforce unique memberId per community', async () => {
      await createTestProfile(testCommunityId, 'alice', { test: 5 });

      await expect(
        createTestProfile(testCommunityId, 'alice', { test: 7 })
      ).rejects.toThrow();
    });

    it('should allow same memberId in different communities', async () => {
      await createTestProfile('community-1', 'alice', { test: 5 });
      const profile2 = await createTestProfile('community-2', 'alice', { test: 7 });

      expect(profile2).toBeDefined();
      expect(profile2.communityId).toBe('community-2');
    });
  });

  describe('Updating profiles', () => {
    it('should update scores via upsert', async () => {
      const initial = await createTestProfile(testCommunityId, 'bob', {
        sustainability: 5,
      });

      const updated = await testPrisma.memberValueProfile.update({
        where: { id: initial.id },
        data: {
          scoresJson: JSON.stringify({ sustainability: 8, innovation: 9 }),
        },
      });

      expect(JSON.parse(updated.scoresJson)).toEqual({
        sustainability: 8,
        innovation: 9,
      });
    });
  });
});
