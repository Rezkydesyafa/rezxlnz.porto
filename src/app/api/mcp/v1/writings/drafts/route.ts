import { mcpOk, parseJsonBody, withMcpAuth } from '@/lib/mcp/http';
import { createWritingDraftProposal } from '@/lib/mcp/service';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  return withMcpAuth(request, 'portfolio:draft', async (verified) => {
    const body = parseJsonBody(verified.rawBody);
    const result = await createWritingDraftProposal(body, verified.principal, verified.requestId);
    return mcpOk(result.data, verified.requestId, result.replayed ? 200 : 201);
  });
}
