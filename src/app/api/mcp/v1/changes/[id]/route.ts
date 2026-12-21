import { mcpOk, withMcpAuth } from '@/lib/mcp/http';
import { getProposalStatusForMcp } from '@/lib/mcp/service';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withMcpAuth(request, 'portfolio:read', async (verified) => {
    const { id } = await context.params;
    const data = await getProposalStatusForMcp(id, verified.principal);
    return mcpOk(data, verified.requestId);
  });
}
