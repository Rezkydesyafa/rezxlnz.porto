import { mcpOk, withMcpAuth } from '@/lib/mcp/http';
import { listProposalsForMcp } from '@/lib/mcp/service';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  return withMcpAuth(request, 'portfolio:read', async (verified) => {
    const url = new URL(request.url);
    const data = await listProposalsForMcp(url.searchParams, verified.principal);
    return mcpOk(data, verified.requestId);
  });
}
