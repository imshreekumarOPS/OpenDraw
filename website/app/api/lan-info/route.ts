import { NextResponse } from 'next/server';
import { getLanIps } from '@/lib/utils/lan';

export async function GET() {
  try {
    const ips = getLanIps();
    return NextResponse.json({ success: true, data: { ips } });
  } catch (error) {
    console.error('Failed to get LAN IPs:', error);
    return NextResponse.json({ 
      success: false, 
      error: { code: 'INTERNAL', message: 'Failed to detect LAN IPs' } 
    }, { status: 500 });
  }
}
