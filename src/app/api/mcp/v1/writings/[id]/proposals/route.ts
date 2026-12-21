import type { NextRequest } from 'next/server';
import { handleMcpRequest } from '@/lib/mcp/http';
import { proposeWritingUpdateForMcp } from '@/lib/mcp/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return handleMcpRequest(
    request,
    { requiredScope: 'portfolio:draft', action: 'writings.proposal.create', isWrite: true },
    async ({ identity, store, parseJsonBody }) => {
      const data = await proposeWritingUpdateForMcp(store, {
        idOrSlug: id,
        actorId: identity.principal,
        requestId: identity.requestId,
        rawBody: parseJsonBody(),
      });
      return {
        status: data.idempotent_replay ? 200 : 201,
        data,
      };
    },
  );
}
