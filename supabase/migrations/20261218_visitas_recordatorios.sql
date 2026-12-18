-- Visitas desde la ficha: tipo de reunión, lugar, oportunidad y registro de los avisos por WhatsApp.
alter table public.crm_reuniones
  add column if not exists tipo text not null default 'llamada',
  add column if not exists lugar text,
  add column if not exists relation_id uuid references public.crm_relations(id) on delete set null,
  add column if not exists wa_ok boolean not null default false,        -- acordó recibir confirmación y recordatorios por WhatsApp
  add column if not exists wa_confirmacion_at timestamptz,
  add column if not exists wa_24h_at timestamptz,
  add column if not exists wa_1h_at timestamptz;

do $$ begin
  alter table public.crm_reuniones add constraint crm_reuniones_tipo_chk check (tipo in ('llamada','reunion','visita'));
exception when duplicate_object then null; end $$;

create index if not exists crm_reuniones_visitas_idx on public.crm_reuniones (inicio) where tipo = 'visita';

-- Si una visita cambia de horario, los recordatorios vuelven a salir para el horario nuevo.
create or replace function public.trg_reunion_visita_reset()
returns trigger language plpgsql set search_path to 'public' as $$
begin
  if new.tipo = 'visita' and new.inicio is distinct from old.inicio then
    new.recordatorio_24h_at := null; new.recordatorio_1h_at := null;
    new.wa_24h_at := null; new.wa_1h_at := null; new.wa_confirmacion_at := null;
    if new.estado = 'confirmada' then new.estado := 'agendada'; new.confirmo_at := null; end if;
  end if;
  return new;
end $$;
drop trigger if exists reunion_visita_reset on public.crm_reuniones;
create trigger reunion_visita_reset before update of inicio on public.crm_reuniones
  for each row execute function public.trg_reunion_visita_reset();

-- Cambios de horario o cancelación: las reservas de la web avisan por crm-reservas; las visitas, por crm-visita.
create or replace function public.trg_reunion_reserva_cambio()
returns trigger language plpgsql security definer set search_path to 'public' as $$
declare v_accion text;
begin
  if (new.estado = 'cancelada' and old.estado is distinct from 'cancelada')
     or (new.inicio is distinct from old.inicio and new.estado in ('agendada','confirmada')) then
    v_accion := case when new.estado = 'cancelada' then 'cancelar' else 'reprogramar' end;
    if coalesce(new.google_event_id,'') like 'reserva-%' then
      perform public.crm_llamar_funcion('crm-reservas', jsonb_build_object('accion', v_accion, 'id', new.id));
    elsif new.tipo = 'visita' then
      perform public.crm_llamar_funcion('crm-visita', jsonb_build_object('accion', v_accion, 'id', new.id));
    end if;
  end if;
  return new;
end $$;
