#!/usr/bin/env node

/**
 * VLM CLI - Administrative tool for Value Landscape Mapping Lab
 * Usage: tsx src/cli/index.ts <command> [options]
 */

import { PrismaClient } from '@prisma/client';
import { logger } from '../lib/logger';

const prisma = new PrismaClient();

const commands = {
  // Database commands
  'db:stats': async () => {
    const [communities, dimensions, profiles, projections, clusters] = await Promise.all([
      prisma.community.count(),
      prisma.valueDimension.count(),
      prisma.memberValueProfile.count(),
      prisma.landscapeProjection.count(),
      prisma.valueCluster.count(),
    ]);

    console.log('\n📊 Database Statistics\n');
    console.log(`Communities:  ${communities}`);
    console.log(`Dimensions:   ${dimensions}`);
    console.log(`Profiles:     ${profiles}`);
    console.log(`Projections:  ${projections}`);
    console.log(`Clusters:     ${clusters}\n`);
  },

  'db:clean': async () => {
    console.log('🧹 Cleaning database...');
    await prisma.domainEvent.deleteMany();
    await prisma.valueCluster.deleteMany();
    await prisma.projectionSnapshot.deleteMany();
    await prisma.landscapeProjection.deleteMany();
    await prisma.memberValueProfile.deleteMany();
    await prisma.valueDimension.deleteMany();
    await prisma.communityDimensionSet.deleteMany();
    await prisma.memberNote.deleteMany();
    await prisma.tag.deleteMany();
    await prisma.analysisJob.deleteMany();
    await prisma.community.deleteMany();
    await prisma.dimensionTemplate.deleteMany();
    await prisma.integration.deleteMany();
    console.log('✅ Database cleaned');
  },

  // Community commands
  'community:list': async () => {
    const communities = await prisma.community.findMany({
      include: {
        _count: {
          select: { profiles: true, dimensions: true },
        },
      },
    });

    console.log('\n🏘️  Communities\n');
    communities.forEach((c) => {
      console.log(`${c.name} (${c.slug})`);
      console.log(`  ID: ${c.id}`);
      console.log(`  Members: ${c._count.profiles} | Dimensions: ${c._count.dimensions}`);
      console.log(`  Status: ${c.status}`);
      console.log('');
    });
  },

  'community:create': async (name: string, slug: string) => {
    if (!name || !slug) {
      console.error('Usage: community:create <name> <slug>');
      return;
    }

    const community = await prisma.community.create({
      data: { name, slug },
    });

    console.log(`✅ Created community: ${community.name} (${community.id})`);
  },

  // Analytics commands
  'analytics:summary': async (communityId?: string) => {
    if (!communityId) {
      console.error('Usage: analytics:summary <communityId>');
      return;
    }

    const [community, dimensions, profiles, projections, clusters] = await Promise.all([
      prisma.community.findUnique({ where: { id: communityId } }),
      prisma.valueDimension.findMany({ where: { communityId } }),
      prisma.memberValueProfile.findMany({ where: { communityId } }),
      prisma.landscapeProjection.findMany({
        where: { communityId },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.valueCluster.findMany({ where: { communityId, isArchived: false } }),
    ]);

    if (!community) {
      console.error(`Community ${communityId} not found`);
      return;
    }

    console.log(`\n📈 Analytics for "${community.name}"\n`);
    console.log(`Dimensions: ${dimensions.length}`);
    dimensions.forEach((d) => console.log(`  - ${d.name} (${d.key})`));

    console.log(`\nMembers: ${profiles.length}`);

    console.log(`\nRecent Projections: ${projections.length}`);
    projections.forEach((p) => {
      console.log(`  - ${p.technique} (${p.createdAt.toISOString().split('T')[0]})`);
    });

    console.log(`\nActive Clusters: ${clusters.length}`);
    clusters.forEach((c) => {
      const memberCount = JSON.parse(c.memberIdsJson).length;
      console.log(`  - ${c.name}: ${memberCount} members`);
    });
    console.log('');
  },

  // Export commands
  'export:community': async (communityId?: string) => {
    if (!communityId) {
      console.error('Usage: export:community <communityId>');
      return;
    }

    const [community, dimensions, profiles, projections] = await Promise.all([
      prisma.community.findUnique({ where: { id: communityId } }),
      prisma.valueDimension.findMany({ where: { communityId } }),
      prisma.memberValueProfile.findMany({ where: { communityId } }),
      prisma.landscapeProjection.findMany({ where: { communityId } }),
    ]);

    if (!community) {
      console.error(`Community ${communityId} not found`);
      return;
    }

    const exportData = {
      community,
      dimensions,
      profiles: profiles.map((p) => ({
        ...p,
        scores: JSON.parse(p.scoresJson),
      })),
      projections: projections.map((p) => ({
        ...p,
        coordinates: JSON.parse(p.coordinatesJson),
        metadata: p.metadata ? JSON.parse(p.metadata) : null,
      })),
    };

    const filename = `vlm-export-${community.slug}-${Date.now()}.json`;
    console.log(JSON.stringify(exportData, null, 2));
    console.log(`\n💾 Export complete. Save above to ${filename}`);
  },

  // Help
  help: async () => {
    console.log(`
🗺️  VLM CLI - Value Landscape Mapping Lab

USAGE:
  tsx src/cli/index.ts <command> [options]

COMMANDS:
  Database:
    db:stats                    Show database statistics
    db:clean                    Clean all data (DESTRUCTIVE)

  Community:
    community:list              List all communities
    community:create <name> <slug>   Create a new community

  Analytics:
    analytics:summary <id>      Show detailed community analytics

  Export:
    export:community <id>       Export community data as JSON

  General:
    help                        Show this help message

EXAMPLES:
  tsx src/cli/index.ts db:stats
  tsx src/cli/index.ts community:create "My Community" "my-community"
  tsx src/cli/index.ts analytics:summary abc-123
    `);
  },
};

// Main execution
async function main() {
  const [,, command, ...args] = process.argv;

  if (!command || command === 'help') {
    await commands.help();
    process.exit(0);
  }

  const handler = commands[command as keyof typeof commands];

  if (!handler) {
    console.error(`❌ Unknown command: ${command}`);
    console.error('Run "help" to see available commands');
    process.exit(1);
  }

  try {
    await handler(...args);
  } catch (error) {
    logger.error({ err: error }, 'CLI command failed');
    console.error(`❌ Error: ${(error as Error).message}`);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
