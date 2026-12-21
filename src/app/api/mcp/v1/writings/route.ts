import type { NextRequest } from 'next/server';
import { handleMcpRequest } from '@/lib/mcp/http';
import { listWritingsForMcp } from '@/lib/mcp/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  return handleMcpRequest(
    request,
    { requiredScope: 'portfolio:read', action: 'writings.list' },
    async ({ store, query }) => ({
      data: await listWritingsForMcp(store, query),
    }),
  );
}
