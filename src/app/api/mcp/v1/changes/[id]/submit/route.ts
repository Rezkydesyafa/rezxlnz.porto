import { mcpOk, parseJsonBody, withMcpAuth } from '@/lib/mcp/http';
import { submitProposalForMcp } from '@/lib/mcp/service';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withMcpAuth(request, 'portfolio:submit', async (verified) => {
    const { id } = await context.params;
    const body = parseJsonBody(verified.rawBody);
    const data = await submitProposalForMcp(id, body, verified.principal);
    return mcpOk(data, verified.requestId);
  });
}
