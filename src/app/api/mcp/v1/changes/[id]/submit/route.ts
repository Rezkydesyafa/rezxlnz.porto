import type { NextRequest } from 'next/server';
import { handleMcpRequest } from '@/lib/mcp/http';
import { submitChangeForMcp } from '@/lib/mcp/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return handleMcpRequest(
    request,
    { requiredScope: 'portfolio:submit', action: 'changes.submit', isWrite: true },
    async ({ identity, store, parseJsonBody }) => {
      const data = await submitChangeForMcp(store, {
        actorId: identity.principal,
        changeId: id,
        rawBody: parseJsonBody(),
      });
      return {
        status: 200,
        data,
      };
    },
  );
}
