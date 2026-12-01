-- Va sola: ALTER TYPE ... ADD VALUE no puede compartir transacción con su uso.
alter type crm_unidad add value if not exists 'wholesaling';
