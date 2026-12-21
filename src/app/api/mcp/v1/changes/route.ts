import type { NextRequest } from 'next/server';
import { handleMcpRequest } from '@/lib/mcp/http';
import { listChangesForMcp } from '@/lib/mcp/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  return handleMcpRequest(
    request,
    { requiredScope: 'portfolio:read', action: 'changes.list' },
    async ({ identity, store, query }) => ({
      data: await listChangesForMcp(store, identity.principal, query),
    }),
  );
}
