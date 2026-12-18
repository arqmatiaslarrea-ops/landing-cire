-- La lista de Contactos necesita saber el origen para separar los chats viejos que entraron con el historial de
-- WhatsApp Business (origen_canal = 'whatsapp_historial') de los leads. Se agrega la columna al final de la vista.
create or replace view public.crm_vista_contactos with (security_invoker = true) as
 SELECT id,
    nombre,
    email,
    telefono,
    barrio,
    empresa,
    created_at,
    COALESCE(( SELECT array_agg(p.perfil::text ORDER BY p.perfil) AS array_agg
           FROM crm_contact_profiles p
          WHERE p.contact_id = c.id), '{}'::text[]) AS perfiles,
    COALESCE(( SELECT jsonb_agg(jsonb_build_object('unidad', r.unidad, 'embudo', r.embudo, 'etapa', r.etapa, 'estado', r.estado, 'responsable', r.responsable, 'proximo_paso', r.proximo_paso) ORDER BY r.updated_at DESC) AS jsonb_agg
           FROM crm_relations r
          WHERE r.contact_id = c.id), '[]'::jsonb) AS relaciones,
    ( SELECT max(a.created_at) AS max
           FROM crm_activities a
          WHERE a.contact_id = c.id) AS ultima_actividad,
    origen_canal
   FROM crm_contacts c;
