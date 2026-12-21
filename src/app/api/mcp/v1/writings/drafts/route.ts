import type { NextRequest } from 'next/server';
import { handleMcpRequest } from '@/lib/mcp/http';
import { createWritingDraftForMcp } from '@/lib/mcp/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  return handleMcpRequest(
    request,
    { requiredScope: 'portfolio:draft', action: 'writings.draft.create', isWrite: true },
    async ({ identity, store, parseJsonBody }) => {
      const data = await createWritingDraftForMcp(store, {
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
