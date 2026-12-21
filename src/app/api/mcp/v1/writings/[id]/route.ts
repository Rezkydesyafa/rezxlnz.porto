import type { NextRequest } from 'next/server';
import { handleMcpRequest } from '@/lib/mcp/http';
import { getWritingForMcp } from '@/lib/mcp/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return handleMcpRequest(
    request,
    { requiredScope: 'portfolio:read', action: 'writings.get' },
    async ({ store }) => ({
      data: await getWritingForMcp(store, id),
    }),
  );
}
