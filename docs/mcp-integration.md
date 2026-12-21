# MCP Integration Guide (`rezky-mcp` <-> `rezxlnz.porto`)

Protected server-to-server REST API under `/api/mcp/v1` allowing `rezky-mcp`
(Cloudflare Workers) to read published portfolio content and propose drafts or
revisions without ever modifying live public content prior to human approval in
the existing CMS admin panel (`/admin/changes`).

## Endpoints

OpenAPI contract: [`docs/openapi.portfolio-v1.yaml`](./openapi.portfolio-v1.yaml).

| Method | Path | Scope | Behavior |
|---|---|---|---|
| `GET` | `/api/mcp/v1/writings` | `portfolio:read` | List published writings (`query`, `tag`, `cursor`, `limit`) |
| `GET` | `/api/mcp/v1/writings/{id}` | `portfolio:read` | Get published writing detail by UUID or slug |
| `POST` | `/api/mcp/v1/writings/drafts` | `portfolio:draft` | Create a draft proposal (unpublished, not in `writings`) |
| `POST` | `/api/mcp/v1/writings/{id}/proposals` | `portfolio:draft` | Propose update to a published writing with `expected_version` |
| `GET` | `/api/mcp/v1/projects` | `portfolio:read` | List published projects (`query`, `tag`, `category`, `cursor`, `limit`) |
| `GET` | `/api/mcp/v1/projects/{id}` | `portfolio:read` | Get published project detail by UUID or slug (includes `gallery`) |
| `POST` | `/api/mcp/v1/projects/drafts` | `portfolio:draft` | Create a draft proposal (unpublished, not in `projects`) |
| `POST` | `/api/mcp/v1/projects/{id}/proposals` | `portfolio:draft` | Propose update to a published project with `expected_version` |
| `GET` | `/api/mcp/v1/changes` | `portfolio:read` | List caller's own proposals (`status`, `entity_type`, `cursor`, `limit`) |
| `GET` | `/api/mcp/v1/changes/{id}` | `portfolio:read` | Proposal status and references |
| `GET` | `/api/mcp/v1/changes/{id}/preview` | `portfolio:read` | Before/after diff, `preview_hash`, and conflict validation |
| `POST` | `/api/mcp/v1/changes/{id}/submit` | `portfolio:submit` | Move `draft` -> `in_review` using matching `preview_hash` |

Admin review actions live strictly inside `/admin/changes` (protected by
Supabase Auth + `ADMIN_EMAILS`). The MCP integration identity cannot approve,
reject, delete, or roll back content.

## Canonical HMAC-SHA256 Signing Specification

Required headers on every request:

- `x-mcp-key-id`: active key ID (`[A-Za-z0-9._-]{1,64}`)
- `x-mcp-timestamp`: Unix epoch seconds (10 digits, allowed skew defaults to ±60s)
- `x-mcp-nonce`: unique nonce (`[A-Za-z0-9._-]{16,128}`), stored atomically in `public.mcp_replay_nonces`
- `x-mcp-request-id`: correlation ID (`[A-Za-z0-9._:-]{1,128}`)
- `x-mcp-principal`: verified owner principal (e.g. `github:12345678`)
- `x-mcp-scopes`: sorted unique space-separated scopes (`portfolio:read`, `portfolio:draft`, `portfolio:submit`)
- `x-mcp-audience`: exact API base URL without trailing slash (e.g. `https://www.rezkydesyafa.my.id/api/mcp/v1`)
- `x-mcp-body-sha256`: lowercase hex SHA-256 of raw UTF-8 request body bytes (empty body = SHA-256 of `""`)
- `x-mcp-signature`: lowercase hex HMAC-SHA256 over the canonical string below

Canonical signing string (UTF-8, joined with `\n`):

```text
MCP-HMAC-SHA256-V1
<key_id>
<timestamp>
<nonce>
<request_id>
<principal>
<canonical_scopes>
<UPPERCASE_METHOD>
<canonical_path_and_query>
<body_sha256>
<audience>
```

Canonicalization rules:
- Query parameters sorted lexicographically by `(key, value)` and RFC 3986 percent-encoded.
- Rejects `..`, `\`, `//`, `%2f`, `%5c`, `%2e%2e`, control characters, and duplicate comma-joined auth headers.
- Signature and body hash are compared using `crypto.timingSafeEqual`.
- Replay nonce is consumed via `public.consume_mcp_nonce` ONLY after signature verification succeeds; if the replay store is unavailable, the API fails closed with `503 UPSTREAM_UNAVAILABLE`.

## Environment Variables (Server Only)

Add to Vercel (separate values for Preview/Staging and Production):

```env
PORTFOLIO_INTEGRATION_KEY_ID=mcp-v1-primary
PORTFOLIO_INTEGRATION_SECRET=<random-secret-at-least-32-chars>
# Optional key ring JSON for zero-downtime secret rotation:
MCP_INTEGRATION_KEYS_JSON=
MCP_API_AUDIENCE=https://www.rezkydesyafa.my.id/api/mcp/v1
MCP_ALLOWED_PRINCIPALS=github:<YOUR_NUMERIC_GITHUB_ID>
MCP_SIGNATURE_MAX_SKEW_SECONDS=60
MCP_REPLAY_TTL_SECONDS=300
MCP_MAX_BODY_BYTES=131072
```

Never expose these variables with a `NEXT_PUBLIC_` prefix.

## Zero-Downtime Secret Rotation Runbook

1. Generate a new 48+ byte random secret.
2. Add both old (with `expiresAt` overlap timestamp) and new keys to `MCP_INTEGRATION_KEYS_JSON` in Vercel and redeploy.
3. Update `PORTFOLIO_INTEGRATION_KEY_ID` and `PORTFOLIO_INTEGRATION_SECRET` in `rezky-mcp` Worker secrets.
4. Smoke test signed read requests using the new key ID.
5. After `expiresAt` passes (or traffic confirms migration), remove the old key from `MCP_INTEGRATION_KEYS_JSON`.

## Database Migration Rollout

Migration file: `supabase/migrations/0013_mcp_integration.sql`.

1. **Do not apply directly to production first.**
2. Apply `0013_mcp_integration.sql` on local/staging Supabase and run `npm run check:setup`.
3. Verify RLS denies anon/authenticated access to:
   - `content_change_proposals`
   - `content_revisions`
   - `mcp_replay_nonces`
   - `mcp_audit_logs`
4. Verify full draft -> preview -> submit -> approve -> rollback flow in staging `/admin/changes`.
5. Take a production database backup before applying `0013_mcp_integration.sql` to production upon explicit owner approval.

## Verification Commands

```bash
npm run lint
npm run typecheck
npm test
npm run test:security
npm run test:integration
npm run build
npm run check:setup
```
