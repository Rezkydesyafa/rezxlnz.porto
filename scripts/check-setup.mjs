/**
 * Runtime Supabase setup check. This validates the environment and the schema
 * expected by migrations 0001-0012; it does not run migrations.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadEnv() {
  const envPath = path.join(root, '.env');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf-8').split(/\r?\n/)) {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)\s*$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  }
}
loadEnv();

const requiredEnv = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'ADMIN_EMAILS',
];
let failed = false;

for (const name of requiredEnv) {
  const present = Boolean(process.env[name]?.trim());
  console.log(`${name}: ${present ? 'OK' : 'MISSING'}`);
  if (!present) failed = true;
}

const aiEncryptionKey = process.env.AI_SETTINGS_ENCRYPTION_KEY?.trim() ?? '';
console.log(
  `AI_SETTINGS_ENCRYPTION_KEY: ${
    aiEncryptionKey.length >= 32 ? 'OK' : 'MISSING/TOO SHORT (required when AI is enabled)'
  }`,
);

const mcpSecret = process.env.PORTFOLIO_INTEGRATION_SECRET?.trim() ?? '';
const mcpKeysJson = process.env.MCP_INTEGRATION_KEYS_JSON?.trim() ?? '';
const mcpPrincipals = process.env.MCP_ALLOWED_PRINCIPALS?.trim() ?? '';
console.log(
  `MCP signing keys: ${
    mcpSecret.length >= 32 || mcpKeysJson ? 'OK' : 'MISSING (required for /api/mcp/v1)'
  }`,
);
console.log(
  `MCP_ALLOWED_PRINCIPALS: ${
    mcpPrincipals ? 'OK' : 'MISSING (required for /api/mcp/v1)'
  }`,
);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  process.exitCode = 1;
  process.exit();
}

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const tables = {
  site_settings: [
    'id', 'name', 'subtitle', 'location', 'summary', 'description', 'email',
    'github_url', 'linkedin_url', 'instagram_url', 'availability_text',
    'profile_image_url', 'content_initialized', 'about_title', 'about_subtitle', 'about_p1', 'about_p2',
    'skills', 'uses_title', 'uses_subtitle', 'uses_image_url', 'resume_url',
    'resume_phone', 'resume_target_role', 'resume_headline', 'resume_summary',
    'resume_education', 'resume_skill_groups', 'resume_ats_keywords',
    'resume_linkedin_about', 'resume_github_suggestions', 'resume_sections',
    'resume_profiles',
  ],
  ai_chatbot_settings: [
    'id', 'enabled', 'provider', 'model', 'base_url', 'encrypted_api_key',
    'system_prompt', 'temperature', 'created_at', 'updated_at',
  ],
  stack_items: ['id', 'label', 'sort_order', 'published'],
  experiences: ['id', 'company', 'role', 'status', 'date_label', 'description', 'responsibilities', 'sort_order', 'is_featured', 'published'],
  projects: ['id', 'slug', 'title', 'description', 'body_markdown', 'date', 'category', 'role', 'tags', 'image_url', 'github_url', 'live_url', 'featured', 'sort_order', 'published', 'view_count', 'version'],
  project_images: ['id', 'project_id', 'image_url', 'caption', 'sort_order'],
  writings: ['id', 'slug', 'title', 'description', 'body_markdown', 'date', 'tags', 'featured', 'published', 'view_count', 'version'],
  content_change_proposals: ['id', 'entity_type', 'entity_id', 'operation', 'proposed_payload', 'base_snapshot', 'base_version', 'preview_hash', 'status', 'actor_id', 'request_id', 'idempotency_key', 'request_hash', 'revalidation_status'],
  content_revisions: ['id', 'entity_type', 'entity_id', 'version', 'snapshot', 'source', 'proposal_id', 'created_by'],
  mcp_replay_nonces: ['key_id', 'nonce', 'request_id', 'expires_at'],
  mcp_audit_logs: ['id', 'request_id', 'source', 'actor_id', 'action', 'status_code', 'error_code'],
  achievements: ['id', 'title', 'issuer', 'image_url', 'issued_at', 'description', 'skills', 'verify_url', 'cert_number', 'type', 'category', 'sort_order', 'published'],
  uses_groups: ['id', 'category', 'icon', 'sort_order'],
  uses_items: ['id', 'group_id', 'name', 'description', 'sort_order', 'published'],
  media_assets: ['id', 'file_name', 'url', 'bucket', 'path', 'mime_type'],
  admin_users: ['id', 'user_id', 'email', 'role'],
  messages: ['id', 'name', 'email', 'subject', 'message', 'is_read', 'ip_hash', 'user_agent'],
  comments: ['id', 'writing_id', 'writing_slug', 'author_name', 'author_email', 'body', 'approved'],
  project_translations: ['id', 'project_id', 'locale', 'title', 'description', 'body_markdown', 'category', 'role', 'tags'],
  writing_translations: ['id', 'writing_id', 'locale', 'title', 'description', 'body_markdown', 'tags'],
};

for (const [table, columns] of Object.entries(tables)) {
  const { error } = await supabase
    .from(table)
    .select(columns.join(','))
    .limit(0);
  const status = error ? 'FAIL' : 'OK';
  console.log(`${table}: ${status}`);
  if (error) failed = true;
}

const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();
const hasBucket =
  !bucketError &&
  buckets?.some((bucket) => bucket.id === 'portfolio-media' && bucket.public === true);
console.log(`portfolio-media bucket: ${hasBucket ? 'OK' : 'FAIL'}`);
if (!hasBucket) failed = true;

process.exitCode = failed ? 1 : 0;
