import type { NextRequest } from 'next/server';
import { handleMcpRequest } from '@/lib/mcp/http';
import { previewChangeForMcp } from '@/lib/mcp/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return handleMcpRequest(
    request,
    { requiredScope: 'portfolio:read', action: 'changes.preview' },
    async ({ identity, store }) => ({
      data: await previewChangeForMcp(store, identity.principal, id),
    }),
  );
}
