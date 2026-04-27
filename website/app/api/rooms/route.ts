import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateRoomCode } from '@/lib/utils/roomCode';
import { z } from 'zod';

const CreateRoomSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  hostDisplayName: z.string().min(1).max(40).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const { title, hostDisplayName } = CreateRoomSchema.parse(body);

    // Generate a unique room code
    let code = '';
    let isUnique = false;
    let attempts = 0;

    while (!isUnique && attempts < 5) {
      code = generateRoomCode();
      const existing = await prisma.room.findUnique({ where: { code } });
      if (!existing) isUnique = true;
      attempts++;
    }

    if (!isUnique) {
      // Fallback to longer code if collision persists
      code = generateRoomCode() + generateRoomCode().slice(0, 2);
    }

    const room = await prisma.room.create({
      data: {
        code,
        title: title || 'Untitled Room',
        hostDisplayName,
      },
    });

    return NextResponse.json({ success: true, data: { room } });
  } catch (error) {
    console.error('Failed to create room:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ 
        success: false, 
        error: { code: 'VALIDATION', message: error.issues[0].message } 
      }, { status: 400 });
    }
    return NextResponse.json({ 
      success: false, 
      error: { code: 'INTERNAL', message: 'Failed to create room' } 
    }, { status: 500 });
  }
}
