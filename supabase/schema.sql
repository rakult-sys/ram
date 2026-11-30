create table if not exists public.equipment (
  id text primary key,
  name text not null,
  category text not null,
  location text not null,
  quantity integer not null check (quantity >= 0),
  status text not null check (status in ('Available', 'In Use', 'Under Repair')),
  condition text not null check (condition in ('New', 'Good', 'Fair', 'Poor')),
  description text not null default ''
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  equipment_id text not null references public.equipment(id) on delete restrict,
  owner_id uuid not null references auth.users(id) on delete cascade,
  reporter_name text not null,
  issue_type text not null,
  description text not null,
  status text not null default 'Reported'
    check (status in ('Reported', 'Under Review', 'In Repair', 'Resolved')),
  created_at timestamptz not null default now()
);

create table if not exists public.admin_emails (
  email text primary key
);

alter table public.equipment enable row level security;
alter table public.reports enable row level security;
alter table public.admin_emails enable row level security;

create or replace function public.is_labtrack_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_emails
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

create or replace function public.update_labtrack_report_status(
  p_report_id uuid,
  p_status text
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_equipment_id text;
begin
  if not public.is_labtrack_admin() then
    raise exception 'Administrator access required';
  end if;

  if p_status not in ('Reported', 'Under Review', 'In Repair', 'Resolved') then
    raise exception 'Invalid report status';
  end if;

  update public.reports
  set status = p_status
  where id = p_report_id
  returning equipment_id into v_equipment_id;

  if not found then
    raise exception 'Report not found';
  end if;

  if p_status = 'In Repair' then
    update public.equipment set status = 'Under Repair' where id = v_equipment_id;
  elsif p_status = 'Resolved' then
    update public.equipment set status = 'Available' where id = v_equipment_id;
  end if;
end;
$$;

grant usage on schema public to anon, authenticated;
grant select on public.equipment to anon, authenticated;
grant insert, update, delete on public.equipment to authenticated;
grant select, insert, update on public.reports to authenticated;
grant execute on function public.is_labtrack_admin() to anon, authenticated;
grant execute on function public.update_labtrack_report_status(uuid, text) to authenticated;

drop policy if exists "Equipment is readable by everyone" on public.equipment;
create policy "Equipment is readable by everyone"
  on public.equipment for select to anon, authenticated
  using (true);

drop policy if exists "Admins manage equipment" on public.equipment;
create policy "Admins manage equipment"
  on public.equipment for all to authenticated
  using (public.is_labtrack_admin())
  with check (public.is_labtrack_admin());

drop policy if exists "Users read their reports and admins read all" on public.reports;
create policy "Users read their reports and admins read all"
  on public.reports for select to authenticated
  using (owner_id = auth.uid() or public.is_labtrack_admin());

drop policy if exists "Users create their own reports" on public.reports;
create policy "Users create their own reports"
  on public.reports for insert to authenticated
  with check (owner_id = auth.uid());

drop policy if exists "Admins update reports" on public.reports;
create policy "Admins update reports"
  on public.reports for update to authenticated
  using (public.is_labtrack_admin())
  with check (public.is_labtrack_admin());

insert into public.equipment
  (id, name, category, location, quantity, status, condition, description)
values
  ('EQ-101', 'Arduino Uno R3', 'Microcontrollers', 'Electronics Lab, Shelf A', 25, 'Available', 'Good', 'ATmega328P board for beginner projects.'),
  ('EQ-102', 'Raspberry Pi 4 (4GB)', 'Microcontrollers', 'Electronics Lab, Shelf A', 10, 'In Use', 'Good', 'Single-board computer for IoT and Linux work.'),
  ('EQ-103', 'ESP32 Dev Board', 'Microcontrollers', 'Electronics Lab, Shelf B', 15, 'Available', 'New', 'Wi-Fi and Bluetooth microcontroller.'),
  ('EQ-104', 'Cisco 2901 Router', 'Networking', 'Network Lab, Rack 1', 4, 'Available', 'Good', 'Integrated services router for routing practice.'),
  ('EQ-105', '24-Port Network Switch', 'Networking', 'Network Lab, Rack 2', 6, 'Under Repair', 'Fair', 'Managed switch. Port 12 is faulty.'),
  ('EQ-106', 'CAT6 Cable Box (305 m)', 'Cables', 'Network Lab, Store', 8, 'Available', 'New', 'Solid copper UTP cable for wiring labs.'),
  ('EQ-107', 'Breadboard Kit (830 pt)', 'Components', 'Electronics Lab, Shelf C', 40, 'Available', 'Good', 'Solderless breadboard with jumper wires.'),
  ('EQ-108', 'Resistor & Capacitor Kit', 'Components', 'Electronics Lab, Shelf C', 20, 'Available', 'Good', 'Assorted values for circuit building.'),
  ('EQ-109', 'Digital Oscilloscope 100 MHz', 'Instruments', 'Electronics Lab, Bench 2', 5, 'In Use', 'Good', '2-channel scope for signal analysis.'),
  ('EQ-110', 'Digital Multimeter', 'Instruments', 'Electronics Lab, Bench 1', 18, 'Available', 'Fair', 'Measures voltage, current and resistance.'),
  ('EQ-111', 'Desktop PC (Core i5)', 'Computers', 'Computer Lab 2', 30, 'In Use', 'Good', '16 GB RAM, dual boot Windows and Ubuntu.'),
  ('EQ-112', 'HDMI Monitor 22"', 'Computers', 'Computer Lab 1', 12, 'Under Repair', 'Poor', 'Flickering display. Waiting for a replacement panel.')
on conflict (id) do nothing;
