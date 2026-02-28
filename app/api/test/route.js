import { NextResponse } from 'next/server';

export async function GET() {
  console.log('[API] /api/test - Route is working!');
  return NextResponse.json({ message: 'API routes are working!', timestamp: new Date().toISOString() });
}
