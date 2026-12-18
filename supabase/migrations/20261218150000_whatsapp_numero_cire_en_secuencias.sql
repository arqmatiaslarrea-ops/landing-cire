-- Los links de WhatsApp de las secuencias pasan del celular personal de Mati a la línea de WhatsApp Business de CIRE,
-- que entra al CRM (coexistencia vía 360dialog). Solo cambia el número dentro de los textos.
update public.crm_secuencias
set pasos = replace(replace(pasos::text, '5491154950446', '5491173133170'), '5495-0446', '7313-3170')::jsonb
where pasos::text ~ '54950446|5495-0446';
