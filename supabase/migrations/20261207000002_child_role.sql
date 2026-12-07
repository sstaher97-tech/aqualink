-- Separate migration: a new enum value must be committed before other migrations use it.
alter type public.app_role add value if not exists 'child';
