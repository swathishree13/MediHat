-- Pharmacy onboarding, medicine catalogue, stock and patient order requests.
create table pharmacies (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null unique references profiles(id) on delete cascade,
  name text not null, phone text, address text not null, area text not null,
  license_number text, verification verification_status not null default 'pending', review_note text,
  verified_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table medicines (
  id uuid primary key default gen_random_uuid(), name text not null, generic_name text,
  strength text, form text, requires_prescription boolean not null default false,
  active boolean not null default true, created_at timestamptz not null default now()
);
create index medicines_name_search on medicines using gin (to_tsvector('simple', coalesce(name,'') || ' ' || coalesce(generic_name,'')));
create table inventory (
  id uuid primary key default gen_random_uuid(), pharmacy_id uuid not null references pharmacies(id) on delete cascade,
  medicine_id uuid not null references medicines(id), batch_number text not null, expiry_date date not null,
  quantity integer not null default 0 check(quantity >= 0), price_paise integer not null check(price_paise >= 0),
  updated_at timestamptz not null default now(), unique(pharmacy_id, medicine_id, batch_number)
);
create table orders (
  id uuid primary key default gen_random_uuid(), patient_id uuid not null references profiles(id),
  pharmacy_id uuid not null references pharmacies(id), status text not null default 'requested'
    check(status in ('requested','clarification','rejected','approved','ready','completed','cancelled')),
  fulfilment text not null default 'pickup' check(fulfilment in ('pickup','delivery')),
  note text, prescription_path text, total_paise integer not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table order_items (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references orders(id) on delete cascade,
  inventory_id uuid not null references inventory(id), quantity integer not null check(quantity > 0),
  unit_price_paise integer not null check(unit_price_paise >= 0)
);
create index inventory_medicine_available on inventory(medicine_id, quantity) where quantity > 0;
create index orders_patient_recent on orders(patient_id, created_at desc);
create index orders_pharmacy_recent on orders(pharmacy_id, created_at desc);

alter table pharmacies enable row level security;
alter table medicines enable row level security;
alter table inventory enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;

create policy "public sees approved pharmacy directory" on pharmacies for select using(verification='approved' or owner_id=auth.uid() or is_admin());
create policy "pharmacy owner creates profile" on pharmacies for insert with check(owner_id=auth.uid() and exists(select 1 from profiles p where p.id=auth.uid() and p.role='pharmacy'));
create policy "owner edits pending pharmacy" on pharmacies for update using(owner_id=auth.uid() and verification in ('draft','rejected')) with check(owner_id=auth.uid() and verification in ('draft','pending','rejected'));
create policy "admin manages pharmacy verification" on pharmacies for all using(is_admin()) with check(is_admin());
create policy "active medicine catalogue" on medicines for select using(active);
create policy "admin manages catalogue" on medicines for all using(is_admin()) with check(is_admin());
create policy "public sees stock of approved pharmacies" on inventory for select using(exists(select 1 from pharmacies p where p.id=pharmacy_id and p.verification='approved'));
create policy "verified pharmacy manages own stock" on inventory for all using(exists(select 1 from pharmacies p where p.id=pharmacy_id and p.owner_id=auth.uid() and p.verification='approved')) with check(exists(select 1 from pharmacies p where p.id=pharmacy_id and p.owner_id=auth.uid() and p.verification='approved'));
create policy "patients see own orders" on orders for select using(patient_id=auth.uid());
create policy "pharmacy sees received orders" on orders for select using(exists(select 1 from pharmacies p where p.id=pharmacy_id and p.owner_id=auth.uid()));
create policy "patient places own request" on orders for insert with check(patient_id=auth.uid() and exists(select 1 from profiles p where p.id=auth.uid() and p.role='patient'));
create policy "pharmacy updates own requests" on orders for update using(exists(select 1 from pharmacies p where p.id=pharmacy_id and p.owner_id=auth.uid())) with check(exists(select 1 from pharmacies p where p.id=pharmacy_id and p.owner_id=auth.uid()));
create policy "patient reads own order items" on order_items for select using(exists(select 1 from orders o where o.id=order_id and o.patient_id=auth.uid()));
create policy "pharmacy reads received order items" on order_items for select using(exists(select 1 from orders o join pharmacies p on p.id=o.pharmacy_id where o.id=order_id and p.owner_id=auth.uid()));
create policy "patient adds items to own request" on order_items for insert with check(exists(select 1 from orders o where o.id=order_id and o.patient_id=auth.uid() and o.status='requested'));

-- Prescription files are private. Store under the authenticated user's UUID folder.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('prescriptions','prescriptions',false,10485760,array['image/jpeg','image/png','application/pdf'])
on conflict(id) do nothing;
create policy "owner uploads own prescription" on storage.objects for insert to authenticated
with check(bucket_id='prescriptions' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "patient and assigned pharmacy read prescription" on storage.objects for select to authenticated
using(bucket_id='prescriptions' and ((storage.foldername(name))[1]=auth.uid()::text or exists(
 select 1 from orders o join pharmacies p on p.id=o.pharmacy_id
 where o.prescription_path=name and p.owner_id=auth.uid())));
