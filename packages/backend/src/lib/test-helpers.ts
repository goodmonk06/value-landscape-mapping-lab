import { PrismaClient } from '@prisma/client';

export const testPrisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL || 'postgresql://vlm_user:vlm_password@localhost:5432/vlm_db_test?schema=public',
    },
  },
});

export async function cleanDatabase() {
  await testPrisma.landscapeProjection.deleteMany();
  await testPrisma.memberValueProfile.deleteMany();
  await testPrisma.valueDimension.deleteMany();
}

export async function createTestDimension(communityId: string, overrides: Partial<{
  key: string;
  name: string;
  descriptionMarkdown: string;
}> = {}) {
  return testPrisma.valueDimension.create({
    data: {
      communityId,
      key: overrides.key || 'test-dimension',
      name: overrides.name || 'Test Dimension',
      descriptionMarkdown: overrides.descriptionMarkdown || 'Test description',
    },
  });
}

export async function createTestProfile(
  communityId: string,
  memberId: string,
  scores: Record<string, number>
) {
  return testPrisma.memberValueProfile.create({
    data: {
      communityId,
      memberId,
      scoresJson: JSON.stringify(scores),
    },
  });
}
