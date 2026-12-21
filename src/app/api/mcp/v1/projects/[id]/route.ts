import type { NextRequest } from 'next/server';
import { handleMcpRequest } from '@/lib/mcp/http';
import { getProjectForMcp } from '@/lib/mcp/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return handleMcpRequest(
    request,
    { requiredScope: 'portfolio:read', action: 'projects.get' },
    async ({ store }) => ({
      data: await getProjectForMcp(store, id),
    }),
  );
}
