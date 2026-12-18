-- Cuarentena del webhook de WhatsApp: lo que llega sin clave válida no se procesa pero se guarda acá
-- (el historial de la app llega una sola vez). Solo lo lee el service role.
create table if not exists public.crm_whatsapp_crudo (id bigserial primary key, recibido timestamptz not null default now(), ip text, reenviado_por text, agente text, cabeceras text[], campos text[], cuerpo jsonb, procesado_at timestamptz, nota text);
alter table public.crm_whatsapp_crudo enable row level security;
revoke all on public.crm_whatsapp_crudo from anon, authenticated;
create index if not exists ix_crm_whatsapp_crudo_pend on public.crm_whatsapp_crudo (recibido) where procesado_at is null;
