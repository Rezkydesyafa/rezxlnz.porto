-- Private singleton configuration for the portfolio AI chatbot.
-- Provider credentials are encrypted by the application before storage.
create table if not exists public.ai_chatbot_settings (
  id boolean primary key default true check (id = true),
  enabled boolean not null default false,
  provider text not null default 'gemini' check (provider in ('gemini', 'custom')),
  model text not null default 'gemini-2.5-flash-lite',
  base_url text,
  encrypted_api_key text,
  system_prompt text,
  temperature real not null default 0.4 check (temperature >= 0 and temperature <= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.ai_chatbot_settings enable row level security;

-- No anon/authenticated policies are created. Only the server service role may
-- access this table, and the service role bypasses RLS.
revoke all on table public.ai_chatbot_settings from public;
revoke all on table public.ai_chatbot_settings from anon;
revoke all on table public.ai_chatbot_settings from authenticated;
grant all on table public.ai_chatbot_settings to service_role;

drop trigger if exists trg_ai_chatbot_settings_updated on public.ai_chatbot_settings;
create trigger trg_ai_chatbot_settings_updated
  before update on public.ai_chatbot_settings
  for each row execute function public.set_updated_at();
