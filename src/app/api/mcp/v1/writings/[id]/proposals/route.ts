import { mcpOk, parseJsonBody, withMcpAuth } from '@/lib/mcp/http';
import { proposeWritingUpdate } from '@/lib/mcp/service';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withMcpAuth(request, 'portfolio:draft', async (verified) => {
    const { id } = await context.params;
    const body = parseJsonBody(verified.rawBody);
    const result = await proposeWritingUpdate(id, body, verified.principal, verified.requestId);
    return mcpOk(result.data, verified.requestId, result.replayed ? 200 : 201);
  });
}
