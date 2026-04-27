import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import { RoomClient } from './RoomClient';

interface RoomPageProps {
  params: Promise<{ code: string }>;
}

export default async function RoomPage({ params }: RoomPageProps) {
  const { code } = await params;
  
  const room = await prisma.room.findUnique({
    where: { code: code.toUpperCase() },
    include: {
      snapshots: {
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
  });

  if (!room) {
    notFound();
  }

  return <RoomClient roomCode={room.code} initialRoomData={room} />;
}
