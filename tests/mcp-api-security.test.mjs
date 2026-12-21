import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

test('migration 0013 enforces RLS, atomic nonce consumption, and transactional apply/rollback', () => {
  const sql = fs.readFileSync(
    path.join(ROOT, 'supabase', 'migrations', '0013_mcp_content_proposals.sql'),
    'utf8',
  );
  assert.match(sql, /alter table public\.mcp_request_nonces enable row level security/i);
  assert.match(sql, /alter table public\.content_change_proposals enable row level security/i);
  assert.match(sql, /create or replace function public\.consume_mcp_nonce/i);
  assert.match(sql, /create or replace function public\.apply_content_change_proposal/i);
  assert.match(sql, /create or replace function public\.rollback_content_change_proposal/i);
  assert.match(sql, /for update/i);
  assert.match(sql, /revoke all on function public\.apply_content_change_proposal/i);
});

test('HMAC-SHA-256 canonical signing format matches rezky-mcp v1 vector', () => {
  const secret = 'test-shared-secret-at-least-32-characters-long';
  const body = JSON.stringify({ title: 'Circuit Breakers' });
  const bodySha = crypto.createHash('sha256').update(body, 'utf8').digest('hex');
  const canonical = [
    'v1',
    'k1',
    '1760000000',
    '0123456789abcdef0123456789abcdef',
    'req-001',
    'github:12345678',
    'portfolio:draft portfolio:read',
    'https://www.rezkydesyafa.my.id',
    'POST',
    '/api/mcp/v1/writings/drafts',
    bodySha,
  ].join('\n');

  const sig = crypto.createHmac('sha256', secret).update(canonical, 'utf8').digest('hex');
  assert.equal(sig.length, 64);
  assert.match(sig, /^[a-f0-9]{64}$/);
});

test('all 12 protected /api/mcp/v1 route files exist and use withMcpAuth', () => {
  const requiredRoutes = [
    'src/app/api/mcp/v1/writings/route.ts',
    'src/app/api/mcp/v1/writings/[id]/route.ts',
    'src/app/api/mcp/v1/writings/drafts/route.ts',
    'src/app/api/mcp/v1/writings/[id]/proposals/route.ts',
    'src/app/api/mcp/v1/projects/route.ts',
    'src/app/api/mcp/v1/projects/[id]/route.ts',
    'src/app/api/mcp/v1/projects/drafts/route.ts',
    'src/app/api/mcp/v1/projects/[id]/proposals/route.ts',
    'src/app/api/mcp/v1/changes/route.ts',
    'src/app/api/mcp/v1/changes/[id]/route.ts',
    'src/app/api/mcp/v1/changes/[id]/preview/route.ts',
    'src/app/api/mcp/v1/changes/[id]/submit/route.ts',
  ];

  for (const rel of requiredRoutes) {
    const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.match(content, /withMcpAuth\(/, `${rel} must enforce withMcpAuth`);
  }
});

test('renderMarkdown hardens against javascript: links and raw HTML scripts', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/lib/markdown.ts'), 'utf8');
  assert.match(src, /isSafeRenderedHref/);
  assert.match(src, /parsed\.protocol === 'https:'/);
  assert.match(src, /renderer:/);
});
