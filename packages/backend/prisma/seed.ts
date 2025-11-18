import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting seed...');

  const communityId = 'demo-community';

  // Clear existing data for this community
  await prisma.landscapeProjection.deleteMany({ where: { communityId } });
  await prisma.memberValueProfile.deleteMany({ where: { communityId } });
  await prisma.valueDimension.deleteMany({ where: { communityId } });

  // Create value dimensions
  const dimensions = [
    {
      key: 'sustainability',
      name: 'Environmental Sustainability',
      descriptionMarkdown: `
# Environmental Sustainability

How much do you value environmental protection, renewable energy, and sustainable practices?

- **Low (1-3)**: Environmental issues are not a priority
- **Medium (4-7)**: Environmental concerns matter but balance with other priorities
- **High (8-10)**: Environmental sustainability is a core value
      `.trim(),
    },
    {
      key: 'innovation',
      name: 'Innovation & Technology',
      descriptionMarkdown: `
# Innovation & Technology

How important is technological advancement and innovation to you?

- **Low (1-3)**: Prefer traditional approaches and proven methods
- **Medium (4-7)**: Open to new technology when beneficial
- **High (8-10)**: Early adopter, strongly value cutting-edge solutions
      `.trim(),
    },
    {
      key: 'collaboration',
      name: 'Collaboration & Community',
      descriptionMarkdown: `
# Collaboration & Community

How much do you value working together and building community?

- **Low (1-3)**: Prefer independent work and self-reliance
- **Medium (4-7)**: Collaborative when needed
- **High (8-10)**: Community and teamwork are central values
      `.trim(),
    },
    {
      key: 'autonomy',
      name: 'Individual Autonomy',
      descriptionMarkdown: `
# Individual Autonomy

How much do you value personal freedom and self-determination?

- **Low (1-3)**: Comfortable with structure and guidance
- **Medium (4-7)**: Balance between autonomy and collaboration
- **High (8-10)**: Independence and self-direction are paramount
      `.trim(),
    },
    {
      key: 'social_impact',
      name: 'Social Impact',
      descriptionMarkdown: `
# Social Impact

How important is making a positive difference in society?

- **Low (1-3)**: Focus on personal or professional goals
- **Medium (4-7)**: Consider social impact alongside other factors
- **High (8-10)**: Social good is a primary motivator
      `.trim(),
    },
    {
      key: 'transparency',
      name: 'Transparency & Openness',
      descriptionMarkdown: `
# Transparency & Openness

How much do you value open communication and information sharing?

- **Low (1-3)**: Privacy and confidentiality are more important
- **Medium (4-7)**: Selective transparency based on context
- **High (8-10)**: Radical transparency and open-source mindset
      `.trim(),
    },
  ];

  console.log('Creating dimensions...');
  for (const dim of dimensions) {
    await prisma.valueDimension.create({
      data: {
        communityId,
        key: dim.key,
        name: dim.name,
        descriptionMarkdown: dim.descriptionMarkdown,
      },
    });
  }

  // Create member profiles with diverse value combinations
  const members = [
    {
      memberId: 'alice',
      scores: {
        sustainability: 9,
        innovation: 8,
        collaboration: 7,
        autonomy: 5,
        social_impact: 9,
        transparency: 8,
      },
    },
    {
      memberId: 'bob',
      scores: {
        sustainability: 3,
        innovation: 9,
        collaboration: 4,
        autonomy: 9,
        social_impact: 5,
        transparency: 6,
      },
    },
    {
      memberId: 'charlie',
      scores: {
        sustainability: 7,
        innovation: 5,
        collaboration: 9,
        autonomy: 4,
        social_impact: 8,
        transparency: 9,
      },
    },
    {
      memberId: 'diana',
      scores: {
        sustainability: 8,
        innovation: 7,
        collaboration: 8,
        autonomy: 6,
        social_impact: 9,
        transparency: 7,
      },
    },
    {
      memberId: 'ethan',
      scores: {
        sustainability: 2,
        innovation: 9,
        collaboration: 3,
        autonomy: 10,
        social_impact: 4,
        transparency: 5,
      },
    },
    {
      memberId: 'fiona',
      scores: {
        sustainability: 9,
        innovation: 6,
        collaboration: 8,
        autonomy: 5,
        social_impact: 10,
        transparency: 9,
      },
    },
    {
      memberId: 'george',
      scores: {
        sustainability: 5,
        innovation: 8,
        collaboration: 6,
        autonomy: 7,
        social_impact: 6,
        transparency: 7,
      },
    },
    {
      memberId: 'hannah',
      scores: {
        sustainability: 8,
        innovation: 4,
        collaboration: 9,
        autonomy: 4,
        social_impact: 8,
        transparency: 8,
      },
    },
    {
      memberId: 'ivan',
      scores: {
        sustainability: 4,
        innovation: 9,
        collaboration: 5,
        autonomy: 8,
        social_impact: 5,
        transparency: 6,
      },
    },
    {
      memberId: 'julia',
      scores: {
        sustainability: 9,
        innovation: 7,
        collaboration: 9,
        autonomy: 5,
        social_impact: 9,
        transparency: 10,
      },
    },
    {
      memberId: 'kevin',
      scores: {
        sustainability: 6,
        innovation: 8,
        collaboration: 7,
        autonomy: 7,
        social_impact: 7,
        transparency: 8,
      },
    },
    {
      memberId: 'laura',
      scores: {
        sustainability: 3,
        innovation: 6,
        collaboration: 4,
        autonomy: 9,
        social_impact: 4,
        transparency: 5,
      },
    },
  ];

  console.log('Creating member profiles...');
  for (const member of members) {
    await prisma.memberValueProfile.create({
      data: {
        memberId: member.memberId,
        communityId,
        scoresJson: JSON.stringify(member.scores),
      },
    });
  }

  console.log(`✅ Seeded ${dimensions.length} dimensions and ${members.length} member profiles`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
