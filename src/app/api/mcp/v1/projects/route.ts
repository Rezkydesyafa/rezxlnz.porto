import { mcpOk, withMcpAuth } from '@/lib/mcp/http';
import { listProjectsForMcp } from '@/lib/mcp/service';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  return withMcpAuth(request, 'portfolio:read', async (verified) => {
    const url = new URL(request.url);
    const data = await listProjectsForMcp(url.searchParams);
    return mcpOk(data, verified.requestId);
  });
}
