import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Rich Seed Data with Multiple Scenarios
 *
 * Scenarios:
 * 1. Startup Community (tight values)
 * 2. Growing Tech Community (emerging splits)
 * 3. Political Discussion Group (polarized)
 * 4. University Department (dept-based clustering)
 * 5. Global NGO (diverse international)
 */

async function seedDimensionTemplates() {
  console.log('📝 Seeding dimension templates...');

  const templates = [
    {
      name: 'Startup Values',
      description: 'Value dimensions for early-stage startup teams',
      category: 'startup',
      dimensionsJson: JSON.stringify([
        {
          key: 'growth',
          name: 'Growth Mindset',
          description: 'Prioritizing rapid scaling vs sustainable growth',
        },
        {
          key: 'risk',
          name: 'Risk Tolerance',
          description: 'Comfort with uncertainty and experimentation',
        },
        {
          key: 'work_life',
          name: 'Work-Life Balance',
          description: 'Value placed on personal time vs hustle culture',
        },
        {
          key: 'hierarchy',
          name: 'Flat vs Hierarchical',
          description: 'Preference for org structure',
        },
      ]),
    },
    {
      name: 'Political Compass',
      description: 'Political and ideological dimensions',
      category: 'political',
      dimensionsJson: JSON.stringify([
        {
          key: 'economic_left_right',
          name: 'Economic Left-Right',
          description: 'Government intervention vs free market',
        },
        {
          key: 'social_progressive_conservative',
          name: 'Social Progressive-Conservative',
          description: 'Traditional vs progressive social values',
        },
        {
          key: 'environmental',
          name: 'Environmental Priority',
          description: 'Climate action vs economic growth',
        },
        {
          key: 'globalism',
          name: 'Globalism vs Nationalism',
          description: 'International cooperation vs national sovereignty',
        },
      ]),
    },
  ];

  for (const template of templates) {
    await prisma.dimensionTemplate.upsert({
      where: { name: template.name },
      update: template,
      create: template,
    });
  }

  console.log(`✅ Created ${templates.length} dimension templates`);
}

async function seedScenario1_Startup() {
  console.log('\n🚀 Seeding Scenario 1: Early Startup...');

  const community = await prisma.community.create({
    data: {
      name: 'TechVenture Startup',
      slug: 'techventure',
      description: 'Early-stage SaaS startup (10 people)',
      memberCount: 10,
    },
  });

  // Create dimensions
  const dimensions = [
    { key: 'innovation', name: 'Innovation Drive' },
    { key: 'customer_focus', name: 'Customer Focus' },
    { key: 'speed', name: 'Speed vs Quality' },
    { key: 'autonomy', name: 'Autonomy' },
    { key: 'transparency', name: 'Transparency' },
  ];

  for (const dim of dimensions) {
    await prisma.valueDimension.create({
      data: {
        communityId: community.id,
        key: dim.key,
        name: dim.name,
        descriptionMarkdown: `Value dimension: ${dim.name}`,
      },
    });
  }

  // Create tight cluster of aligned members
  const members = [
    { id: 'founder1', scores: { innovation: 10, customer_focus: 9, speed: 8, autonomy: 7, transparency: 9 } },
    { id: 'founder2', scores: { innovation: 9, customer_focus: 10, speed: 9, autonomy: 8, transparency: 9 } },
    { id: 'eng1', scores: { innovation: 9, customer_focus: 7, speed: 7, autonomy: 9, transparency: 8 } },
    { id: 'eng2', scores: { innovation: 8, customer_focus: 6, speed: 8, autonomy: 9, transparency: 7 } },
    { id: 'designer', scores: { innovation: 8, customer_focus: 10, speed: 6, autonomy: 7, transparency: 8 } },
    { id: 'pm', scores: { innovation: 7, customer_focus: 10, speed: 8, autonomy: 6, transparency: 9 } },
    { id: 'sales1', scores: { innovation: 6, customer_focus: 10, speed: 9, autonomy: 7, transparency: 7 } },
    { id: 'sales2', scores: { innovation: 5, customer_focus: 9, speed: 10, autonomy: 6, transparency: 6 } },
    { id: 'ops', scores: { innovation: 6, customer_focus: 8, speed: 7, autonomy: 8, transparency: 10 } },
    { id: 'data', scores: { innovation: 8, customer_focus: 7, speed: 6, autonomy: 9, transparency: 9 } },
  ];

  for (const member of members) {
    await prisma.memberValueProfile.create({
      data: {
        communityId: community.id,
        memberId: member.id,
        scoresJson: JSON.stringify(member.scores),
        metadata: JSON.stringify({ scenario: 'startup', role: member.id }),
      },
    });
  }

  console.log(`✅ Created startup community with ${members.length} members`);
  return community.id;
}

async function seedScenario2_GrowingTech() {
  console.log('\n📈 Seeding Scenario 2: Growing Tech Community...');

  const community = await prisma.community.create({
    data: {
      name: 'DevHub Community',
      slug: 'devhub',
      description: 'Growing developer community (50 members)',
      memberCount: 50,
    },
  });

  const dimensions = [
    { key: 'open_source', name: 'Open Source Priority' },
    { key: 'pragmatism', name: 'Pragmatism vs Idealism' },
    { key: 'community', name: 'Community Engagement' },
    { key: 'learning', name: 'Learning & Teaching' },
    { key: 'commercial', name: 'Commercial Focus' },
  ];

  for (const dim of dimensions) {
    await prisma.valueDimension.create({
      data: {
        communityId: community.id,
        key: dim.key,
        name: dim.name,
        descriptionMarkdown: `Value dimension: ${dim.name}`,
      },
    });
  }

  // Create three emerging clusters
  const clusters = {
    opensource_advocates: Array.from({ length: 20 }, (_, i) => ({
      id: `oss_advocate_${i}`,
      scores: {
        open_source: 9 + Math.random(),
        pragmatism: 3 + Math.random() * 2,
        community: 8 + Math.random(),
        learning: 9 + Math.random(),
        commercial: 3 + Math.random() * 2,
      },
    })),
    pragmatic_professionals: Array.from({ length: 18 }, (_, i) => ({
      id: `professional_${i}`,
      scores: {
        open_source: 5 + Math.random() * 2,
        pragmatism: 8 + Math.random(),
        community: 5 + Math.random() * 2,
        learning: 6 + Math.random() * 2,
        commercial: 8 + Math.random(),
      },
    })),
    hobbyists: Array.from({ length: 12 }, (_, i) => ({
      id: `hobbyist_${i}`,
      scores: {
        open_source: 7 + Math.random(),
        pragmatism: 6 + Math.random() * 2,
        community: 9 + Math.random(),
        learning: 10,
        commercial: 2 + Math.random() * 2,
      },
    })),
  };

  for (const cluster of Object.values(clusters)) {
    for (const member of cluster) {
      await prisma.memberValueProfile.create({
        data: {
          communityId: community.id,
          memberId: member.id,
          scoresJson: JSON.stringify(member.scores),
        },
      });
    }
  }

  console.log(`✅ Created growing tech community with 50 members in 3 emerging clusters`);
  return community.id;
}

async function seedScenario3_Political() {
  console.log('\n🗳️  Seeding Scenario 3: Political Discussion Group...');

  const community = await prisma.community.create({
    data: {
      name: 'Policy Forum',
      slug: 'policy-forum',
      description: 'Polarized political discussion group (40 members)',
      memberCount: 40,
    },
  });

  const dimensions = [
    { key: 'economic', name: 'Economic Policy (Left-Right)' },
    { key: 'social', name: 'Social Issues (Progressive-Conservative)' },
    { key: 'environment', name: 'Environmental Priority' },
    { key: 'immigration', name: 'Immigration Openness' },
  ];

  for (const dim of dimensions) {
    await prisma.valueDimension.create({
      data: {
        communityId: community.id,
        key: dim.key,
        name: dim.name,
        descriptionMarkdown: `Value dimension: ${dim.name}`,
      },
    });
  }

  // Create polarized clusters
  const left_cluster = Array.from({ length: 15 }, (_, i) => ({
    id: `left_${i}`,
    scores: {
      economic: 8 + Math.random() * 2,
      social: 9 + Math.random(),
      environment: 9 + Math.random(),
      immigration: 9 + Math.random(),
    },
  }));

  const right_cluster = Array.from({ length: 12 }, (_, i) => ({
    id: `right_${i}`,
    scores: {
      economic: 1 + Math.random() * 2,
      social: 1 + Math.random() * 2,
      environment: 2 + Math.random() * 2,
      immigration: 2 + Math.random() * 2,
    },
  }));

  const centrists = Array.from({ length: 13 }, (_, i) => ({
    id: `centrist_${i}`,
    scores: {
      economic: 4 + Math.random() * 3,
      social: 4 + Math.random() * 3,
      environment: 5 + Math.random() * 3,
      immigration: 4 + Math.random() * 3,
    },
  }));

  for (const member of [...left_cluster, ...right_cluster, ...centrists]) {
    await prisma.memberValueProfile.create({
      data: {
        communityId: community.id,
        memberId: member.id,
        scoresJson: JSON.stringify(member.scores),
      },
    });
  }

  console.log(`✅ Created political community with 40 members (polarized + centrists)`);
  return community.id;
}

async function seedScenario4_University() {
  console.log('\n🎓 Seeding Scenario 4: University Department...');

  const community = await prisma.community.create({
    data: {
      name: 'CS Department',
      slug: 'cs-dept',
      description: 'University CS department (60 members)',
      memberCount: 60,
    },
  });

  const dimensions = [
    { key: 'theory', name: 'Theory vs Applied' },
    { key: 'research', name: 'Research Priority' },
    { key: 'teaching', name: 'Teaching Focus' },
    { key: 'industry', name: 'Industry Collaboration' },
    { key: 'interdisciplinary', name: 'Interdisciplinary Work' },
  ];

  for (const dim of dimensions) {
    await prisma.valueDimension.create({
      data: {
        communityId: community.id,
        key: dim.key,
        name: dim.name,
        descriptionMarkdown: `Value dimension: ${dim.name}`,
      },
    });
  }

  // Department-based clusters
  const theorists = Array.from({ length: 12 }, (_, i) => ({
    id: `theory_prof_${i}`,
    scores: {
      theory: 9 + Math.random(),
      research: 10,
      teaching: 5 + Math.random() * 2,
      industry: 2 + Math.random() * 2,
      interdisciplinary: 4 + Math.random() * 3,
    },
  }));

  const systems = Array.from({ length: 15 }, (_, i) => ({
    id: `systems_prof_${i}`,
    scores: {
      theory: 4 + Math.random() * 2,
      research: 8 + Math.random(),
      teaching: 6 + Math.random() * 2,
      industry: 7 + Math.random(),
      interdisciplinary: 6 + Math.random() * 2,
    },
  }));

  const ai_ml = Array.from({ length: 18 }, (_, i) => ({
    id: `ai_prof_${i}`,
    scores: {
      theory: 6 + Math.random() * 2,
      research: 9 + Math.random(),
      teaching: 5 + Math.random() * 2,
      industry: 9 + Math.random(),
      interdisciplinary: 8 + Math.random(),
    },
  }));

  const educators = Array.from({ length: 15 }, (_, i) => ({
    id: `educator_${i}`,
    scores: {
      theory: 5 + Math.random() * 2,
      research: 4 + Math.random() * 2,
      teaching: 10,
      industry: 5 + Math.random() * 2,
      interdisciplinary: 7 + Math.random(),
    },
  }));

  for (const member of [...theorists, ...systems, ...ai_ml, ...educators]) {
    await prisma.memberValueProfile.create({
      data: {
        communityId: community.id,
        memberId: member.id,
        scoresJson: JSON.stringify(member.scores),
      },
    });
  }

  console.log(`✅ Created university department with 60 members in 4 dept clusters`);
  return community.id;
}

async function main() {
  console.log('🌱 Starting rich seed process...\n');

  // Clear existing data
  console.log('🧹 Cleaning existing data...');
  await prisma.domainEvent.deleteMany();
  await prisma.valueCluster.deleteMany();
  await prisma.projectionSnapshot.deleteMany();
  await prisma.landscapeProjection.deleteMany();
  await prisma.memberValueProfile.deleteMany();
  await prisma.valueDimension.deleteMany();
  await prisma.community.deleteMany();
  await prisma.dimensionTemplate.deleteMany();

  // Seed templates
  await seedDimensionTemplates();

  // Seed all scenarios
  await seedScenario1_Startup();
  await seedScenario2_GrowingTech();
  await seedScenario3_Political();
  await seedScenario4_University();

  console.log('\n✨ Rich seed complete!');
  console.log('\n📊 Summary:');
  console.log('  - 4 communities with different characteristics');
  console.log('  - 160 total member profiles');
  console.log('  - 20 value dimensions across communities');
  console.log('  - 2 dimension templates');
  console.log('\nYou can now:');
  console.log('  1. Run projections on each community');
  console.log('  2. Detect clusters automatically');
  console.log('  3. Compare community structures');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
