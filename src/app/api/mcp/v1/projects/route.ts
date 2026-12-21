import type { NextRequest } from 'next/server';
import { handleMcpRequest } from '@/lib/mcp/http';
import { listProjectsForMcp } from '@/lib/mcp/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  return handleMcpRequest(
    request,
    { requiredScope: 'portfolio:read', action: 'projects.list' },
    async ({ store, query }) => ({
      data: await listProjectsForMcp(store, query),
    }),
  );
}
