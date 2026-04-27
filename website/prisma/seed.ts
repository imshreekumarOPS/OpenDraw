import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  const rooms = await Promise.all([
    prisma.room.upsert({
      where: { code: 'DEMO01' },
      update: {},
      create: {
        code: 'DEMO01',
        title: 'Demo Room — Sprint Planning',
        hostDisplayName: 'Pat',
      },
    }),
    prisma.room.upsert({
      where: { code: 'DEMO02' },
      update: {},
      create: {
        code: 'DEMO02',
        title: 'Classroom Example — Cell Biology',
        hostDisplayName: 'Ms. Chen',
      },
    }),
  ]);

  console.log(`✅ Created ${rooms.length} rooms`);
  console.log('🌱 Seed complete.');
}

main()
  .catch(e => {
    console.dir(e, { depth: null });
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
