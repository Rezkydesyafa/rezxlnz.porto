import { mcpOk, withMcpAuth } from '@/lib/mcp/http';
import { getProjectForMcp } from '@/lib/mcp/service';
import { McpApiError } from '@/lib/mcp/signing';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withMcpAuth(request, 'portfolio:read', async (verified) => {
    const { id } = await context.params;
    const byParam = new URL(request.url).searchParams.get('by') ?? 'id';
    if (byParam !== 'id' && byParam !== 'slug') {
      throw new McpApiError('INVALID_INPUT', 'by query param must be id or slug');
    }
    const data = await getProjectForMcp(id, byParam);
    return mcpOk(data, verified.requestId);
  });
}
