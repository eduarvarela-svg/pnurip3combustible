-- =====================================================================
-- Historial de mantenimientos (CRUD) · URIP III
-- Ejecutar una vez en Supabase → SQL Editor → Run.
-- Agrega el tipo de registro (preventivo / frenos) y permite que los
-- administradores creen, editen y eliminen registros del historial.
-- =====================================================================

alter table public.mantenimientos add column if not exists tipo text not null default 'preventivo';
alter table public.mantenimientos add column if not exists descripcion text;
alter table public.mantenimientos add column if not exists conductor text;

do $$ begin
  alter table public.mantenimientos
    add constraint mantenimientos_tipo_chk check (tipo in ('preventivo','frenos'));
exception when duplicate_object then null; end $$;

create index if not exists mantenimientos_veh_tipo_idx on public.mantenimientos (vehiculo_id, tipo, kilometraje desc);

alter table public.mantenimientos enable row level security;

-- Lectura para cualquier usuario con sesión
drop policy if exists mant_crud_select on public.mantenimientos;
create policy mant_crud_select on public.mantenimientos
  for select to authenticated using (true);

-- Crear / editar / eliminar: solo administradores
drop policy if exists mant_crud_insert on public.mantenimientos;
create policy mant_crud_insert on public.mantenimientos
  for insert to authenticated
  with check (exists (select 1 from public.perfiles p where p.id = auth.uid() and p.rol = 'admin'));

drop policy if exists mant_crud_update on public.mantenimientos;
create policy mant_crud_update on public.mantenimientos
  for update to authenticated
  using      (exists (select 1 from public.perfiles p where p.id = auth.uid() and p.rol = 'admin'))
  with check (exists (select 1 from public.perfiles p where p.id = auth.uid() and p.rol = 'admin'));

drop policy if exists mant_crud_delete on public.mantenimientos;
create policy mant_crud_delete on public.mantenimientos
  for delete to authenticated
  using (exists (select 1 from public.perfiles p where p.id = auth.uid() and p.rol = 'admin'));
