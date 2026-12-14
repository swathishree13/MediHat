-- Hospital directory, admin review tools, order notifications and atomic stock reservation.
create table hospitals (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null unique references profiles(id) on delete cascade,
 name text not null, phone text, address text not null, area text not null, registration_number text not null,
 emergency_phone text, services text[] not null default '{}', verification verification_status not null default 'pending', review_note text,
 verified_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table hospitals enable row level security;
create policy "public sees verified hospitals" on hospitals for select using(verification='approved' or owner_id=auth.uid() or is_admin());
create policy "hospital owner applies" on hospitals for insert with check(owner_id=auth.uid() and exists(select 1 from profiles where id=auth.uid() and role='hospital'));
create policy "owner edits returned application" on hospitals for update using(owner_id=auth.uid() and verification in ('draft','rejected')) with check(owner_id=auth.uid() and verification in ('draft','pending','rejected'));
create policy "admin manages hospital review" on hospitals for all using(is_admin()) with check(is_admin());

-- Make patient requests atomic and reserve stock only when the pharmacy approves.
create or replace function place_medicine_request(p_inventory_id uuid, p_quantity integer default 1, p_prescription_path text default null)
returns uuid language plpgsql security definer set search_path=public,storage as $$
declare inv inventory%rowtype; med medicines%rowtype; new_order uuid;
begin
 if auth.uid() is null or not exists(select 1 from profiles where id=auth.uid() and role='patient' and status='active') then raise exception 'Patient sign-in required'; end if;
 if p_quantity < 1 or p_quantity > 20 then raise exception 'Quantity must be between 1 and 20'; end if;
 select * into inv from inventory where id=p_inventory_id for update;
 if not found or inv.expiry_date <= current_date or inv.quantity < p_quantity then raise exception 'Reported stock is no longer available'; end if;
 select * into med from medicines where id=inv.medicine_id and active;
 if not found then raise exception 'Medicine is not available'; end if;
 if med.requires_prescription and p_prescription_path is null then raise exception 'A prescription is required'; end if;
 if p_prescription_path is not null and ((storage.foldername(p_prescription_path))[1] <> auth.uid()::text or not exists(select 1 from storage.objects where bucket_id='prescriptions' and name=p_prescription_path and owner_id=auth.uid()::text)) then raise exception 'Invalid prescription file'; end if;
 if not exists(select 1 from pharmacies where id=inv.pharmacy_id and verification='approved') then raise exception 'Pharmacy is not verified'; end if;
 insert into orders(patient_id,pharmacy_id,fulfilment,prescription_path,total_paise)
 values(auth.uid(),inv.pharmacy_id,'pickup',p_prescription_path,inv.price_paise*p_quantity) returning id into new_order;
 insert into order_items(order_id,inventory_id,quantity,unit_price_paise) values(new_order,inv.id,p_quantity,inv.price_paise);
 return new_order;
end $$;
revoke all on function place_medicine_request(uuid,integer,text) from public;
grant execute on function place_medicine_request(uuid,integer,text) to authenticated;
revoke insert on orders,order_items from authenticated;
alter table order_items add column prescription_path text;
alter table orders add column patient_response text;

create or replace function place_pharmacy_cart(p_items jsonb) returns uuid
language plpgsql security definer set search_path=public,storage as $$
declare line jsonb; inv inventory%rowtype; med medicines%rowtype; target_pharmacy uuid; new_order uuid; total bigint:=0; qty integer; path text;
begin
 if auth.uid() is null or not exists(select 1 from profiles where id=auth.uid() and role='patient' and status='active') then raise exception 'Patient sign-in required'; end if;
 if jsonb_typeof(p_items) is distinct from 'array' then raise exception 'Cart items must be an array'; end if;
 if jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>30 then raise exception 'Cart must contain between 1 and 30 items'; end if;
 if (select count(distinct value->>'inventory_id') from jsonb_array_elements(p_items))<>jsonb_array_length(p_items) then raise exception 'Remove duplicate batches from the cart'; end if;
 -- Lock inventory rows in a stable order to prevent competing requests reserving the same stock.
 perform id from inventory where id in(select (value->>'inventory_id')::uuid from jsonb_array_elements(p_items)) order by id for update;
 for line in select value from jsonb_array_elements(p_items) loop
  qty:=coalesce((line->>'quantity')::integer,0); path:=nullif(line->>'prescription_path','');
  if qty<1 or qty>20 then raise exception 'Quantity must be between 1 and 20'; end if;
  select * into inv from inventory where id=(line->>'inventory_id')::uuid;
  if not found or inv.expiry_date<=current_date or inv.quantity<qty then raise exception 'Reported stock is no longer available'; end if;
  if target_pharmacy is null then target_pharmacy:=inv.pharmacy_id; elsif target_pharmacy<>inv.pharmacy_id then raise exception 'Create separate requests for each pharmacy'; end if;
  select * into med from medicines where id=inv.medicine_id and active;
  if not found then raise exception 'Medicine is not available'; end if;
  if med.requires_prescription and path is null then raise exception 'A prescription is required for '||med.name; end if;
  if path is not null and ((storage.foldername(path))[1]<>auth.uid()::text or not exists(select 1 from storage.objects where bucket_id='prescriptions' and name=path and owner_id=auth.uid()::text)) then raise exception 'Invalid prescription file'; end if;
  total:=total+inv.price_paise*qty;
 end loop;
 if not exists(select 1 from pharmacies where id=target_pharmacy and verification='approved') then raise exception 'Pharmacy is not verified'; end if;
 if total>2147483647 then raise exception 'Cart total is too large'; end if;
 insert into orders(patient_id,pharmacy_id,fulfilment,total_paise) values(auth.uid(),target_pharmacy,'pickup',total::integer) returning id into new_order;
 for line in select value from jsonb_array_elements(p_items) loop
  insert into order_items(order_id,inventory_id,quantity,unit_price_paise,prescription_path)
  select new_order,i.id,(line->>'quantity')::integer,i.price_paise,nullif(line->>'prescription_path','') from inventory i where i.id=(line->>'inventory_id')::uuid;
 end loop;
 return new_order;
end $$;
revoke all on function place_pharmacy_cart(jsonb) from public;
grant execute on function place_pharmacy_cart(jsonb) to authenticated;

create or replace function enforce_order_update() returns trigger language plpgsql set search_path=public as $$
begin
 if auth.uid()=old.patient_id then
  if not exists(select 1 from profiles where id=auth.uid() and status='active') or old.status<>'clarification' or new.status<>old.status or new.patient_id<>old.patient_id or new.pharmacy_id<>old.pharmacy_id or new.total_paise<>old.total_paise or new.prescription_path is distinct from old.prescription_path or new.fulfilment<>old.fulfilment or new.note is distinct from old.note or new.created_at<>old.created_at then raise exception 'Only an active patient can change a clarification response'; end if;
  new.updated_at=now(); return new;
 end if;
 if new.patient_id<>old.patient_id or new.pharmacy_id<>old.pharmacy_id or new.total_paise<>old.total_paise or new.prescription_path is distinct from old.prescription_path or new.fulfilment<>old.fulfilment or new.patient_response is distinct from old.patient_response or new.created_at<>old.created_at or (new.note is distinct from old.note and new.status<>'clarification') then raise exception 'Order details cannot be changed'; end if;
 if not exists(select 1 from pharmacies p join profiles u on u.id=p.owner_id where p.id=old.pharmacy_id and p.owner_id=auth.uid() and u.status='active') then raise exception 'Only the active receiving pharmacy may update an order'; end if;
 if old.status not in ('requested','clarification','approved','ready') then raise exception 'This order is closed'; end if;
 if new.status not in ('clarification','rejected','approved','ready','completed') then raise exception 'Invalid order transition'; end if;
 if old.status in ('requested','clarification') and new.status not in ('clarification','rejected','approved') then raise exception 'Invalid order transition'; end if;
 if old.status='approved' and new.status not in ('ready','rejected') then raise exception 'Invalid order transition'; end if;
 if old.status='ready' and new.status<>'completed' then raise exception 'Invalid order transition'; end if;
 if new.status='approved' and old.status<>'approved' then
   if exists(select 1 from order_items oi join inventory i on i.id=oi.inventory_id where oi.order_id=old.id and (i.quantity<oi.quantity or i.expiry_date<=current_date)) then raise exception 'Insufficient or expired stock'; end if;
   update inventory i set quantity=i.quantity-oi.quantity,updated_at=now() from order_items oi where oi.order_id=old.id and i.id=oi.inventory_id;
 end if;
 if old.status='approved' and new.status='rejected' then
   update inventory i set quantity=i.quantity+oi.quantity,updated_at=now() from order_items oi where oi.order_id=old.id and i.id=oi.inventory_id;
 end if;
 new.updated_at=now(); return new;
end $$;
create trigger order_update_guard before update on orders for each row execute function enforce_order_update();
create policy "patient responds to clarification" on orders for update using(patient_id=auth.uid() and status='clarification') with check(patient_id=auth.uid() and status='clarification');

-- Order status changes notify the patient. Inventory changes notify signed-in patients who subscribed to that medicine.
create table stock_subscriptions(
 id uuid primary key default gen_random_uuid(), patient_id uuid not null references profiles(id) on delete cascade,
 medicine_id uuid not null references medicines(id) on delete cascade, created_at timestamptz not null default now(),
 unique(patient_id,medicine_id)
);
alter table stock_subscriptions enable row level security;
create policy "patient manages own stock subscriptions" on stock_subscriptions for all using(patient_id=auth.uid() and exists(select 1 from profiles where id=auth.uid() and role='patient' and status='active')) with check(patient_id=auth.uid() and exists(select 1 from profiles where id=auth.uid() and role='patient' and status='active'));
create table favorite_pharmacies(
 patient_id uuid not null references profiles(id) on delete cascade,
 pharmacy_id uuid not null references pharmacies(id) on delete cascade,
 created_at timestamptz not null default now(), primary key(patient_id,pharmacy_id)
);
alter table favorite_pharmacies enable row level security;
create policy "patients manage own pharmacy favorites" on favorite_pharmacies for all using(patient_id=auth.uid() and exists(select 1 from profiles where id=auth.uid() and role='patient' and status='active')) with check(patient_id=auth.uid() and exists(select 1 from profiles where id=auth.uid() and role='patient' and status='active'));

create or replace function notify_order_status() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.status is distinct from old.status then
  insert into notifications(user_id,title,body,link) values(new.patient_id,'Medicine request updated','Your request is now '||replace(new.status,'_',' ')||'.','/orders');
 end if;
 if new.note is distinct from old.note and new.status='clarification' then
  insert into notifications(user_id,title,body,link) values(new.patient_id,'Pharmacy needs more information',coalesce(new.note,'Please reply to the pharmacy.'),'/orders');
 end if;
 if new.patient_response is distinct from old.patient_response then
  insert into notifications(user_id,title,body,link) select p.owner_id,'Patient replied to a request','A patient sent a clarification response.','/orders' from pharmacies p where p.id=new.pharmacy_id;
 end if; return new;
end $$;
create trigger order_status_notification after update of status,note,patient_response on orders for each row execute function notify_order_status();
create or replace function notify_pharmacy_new_order() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into notifications(user_id,title,body,link)
 select p.owner_id,'New patient request','A patient sent a medicine request for your pharmacy.','/orders' from pharmacies p where p.id=new.pharmacy_id;
 return new;
end $$;
create trigger pharmacy_new_order_notification after insert on orders for each row execute function notify_pharmacy_new_order();

create or replace function notify_stock_subscribers() returns trigger language plpgsql security definer set search_path=public as $$
declare med_name text;
begin
 if new.quantity>0 and exists(select 1 from pharmacies where id=new.pharmacy_id and verification='approved') and (tg_op='INSERT' or old.quantity=0 or old.quantity is distinct from new.quantity) then
  select name into med_name from medicines where id=new.medicine_id;
  insert into notifications(user_id,title,body,link)
   select s.patient_id,'Medicine availability updated',coalesce(med_name,'A medicine')||' stock was updated at a verified pharmacy.','/medicines'
   from stock_subscriptions s where s.medicine_id=new.medicine_id;
 end if; return new;
end $$;
create trigger inventory_stock_notification after insert or update of quantity on inventory for each row execute function notify_stock_subscribers();
create policy "pharmacy reads cart prescriptions" on storage.objects for select to authenticated
using(bucket_id='prescriptions' and exists(
 select 1 from order_items oi join orders o on o.id=oi.order_id join pharmacies p on p.id=o.pharmacy_id
 where oi.prescription_path=name and p.owner_id=auth.uid()));

create policy "admin adds audit" on audit_logs for insert with check(is_admin());
create policy "admin sends notifications" on notifications for insert with check(is_admin());
create or replace function audit_admin_changes() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into audit_logs(actor_id,action,entity,entity_id,details) values(auth.uid(),tg_op, tg_table_name, coalesce(new.id,old.id), jsonb_build_object('before',to_jsonb(old),'after',to_jsonb(new)));
 return new;
end $$;
create trigger audit_pharmacy_review after update of verification on pharmacies for each row when(old.verification is distinct from new.verification) execute function audit_admin_changes();
create trigger audit_hospital_review after update of verification on hospitals for each row when(old.verification is distinct from new.verification) execute function audit_admin_changes();
create trigger audit_profile_admin after update of status,role on profiles for each row when(old.status is distinct from new.status or old.role is distinct from new.role) execute function audit_admin_changes();

-- Helpful read access to verification queues is controlled by RLS and the active admin role.
create policy "admin reads all pharmacies" on pharmacies for select using(is_admin());
create policy "admin reads all hospitals" on hospitals for select using(is_admin());
create policy "patient reads medicine details from own requests" on inventory for select using(exists(
 select 1 from order_items oi join orders o on o.id=oi.order_id where oi.inventory_id=inventory.id and o.patient_id=auth.uid()));

-- Recheck account state inside row-level rules as well as in the route guard.
drop policy "pharmacy owner creates profile" on pharmacies;
create policy "pharmacy owner creates profile" on pharmacies for insert with check(owner_id=auth.uid() and exists(select 1 from profiles where id=auth.uid() and role='pharmacy' and status='active'));
drop policy "owner edits pending pharmacy" on pharmacies;
create policy "owner edits pending pharmacy" on pharmacies for update using(owner_id=auth.uid() and verification in ('draft','rejected') and exists(select 1 from profiles where id=auth.uid() and status='active')) with check(owner_id=auth.uid() and verification in ('draft','pending','rejected') and exists(select 1 from profiles where id=auth.uid() and status='active'));
drop policy "hospital owner applies" on hospitals;
create policy "hospital owner applies" on hospitals for insert with check(owner_id=auth.uid() and exists(select 1 from profiles where id=auth.uid() and role='hospital' and status='active'));
drop policy "owner edits returned application" on hospitals;
create policy "owner edits returned application" on hospitals for update using(owner_id=auth.uid() and verification in ('draft','rejected') and exists(select 1 from profiles where id=auth.uid() and status='active')) with check(owner_id=auth.uid() and verification in ('draft','pending','rejected') and exists(select 1 from profiles where id=auth.uid() and status='active'));
drop policy "owner uploads own prescription" on storage.objects;
create policy "active patient uploads own prescription" on storage.objects for insert to authenticated with check(bucket_id='prescriptions' and (storage.foldername(name))[1]=auth.uid()::text and exists(select 1 from profiles where id=auth.uid() and role='patient' and status='active'));
drop policy "verified pharmacy manages own stock" on inventory;
create policy "verified pharmacy manages own stock" on inventory for all using(exists(select 1 from pharmacies p join profiles u on u.id=p.owner_id where p.id=pharmacy_id and p.owner_id=auth.uid() and p.verification='approved' and u.status='active')) with check(exists(select 1 from pharmacies p join profiles u on u.id=p.owner_id where p.id=pharmacy_id and p.owner_id=auth.uid() and p.verification='approved' and u.status='active'));
drop policy "pharmacy updates own requests" on orders;
create policy "pharmacy updates own requests" on orders for update using(exists(select 1 from pharmacies p join profiles u on u.id=p.owner_id where p.id=pharmacy_id and p.owner_id=auth.uid() and u.status='active')) with check(exists(select 1 from pharmacies p join profiles u on u.id=p.owner_id where p.id=pharmacy_id and p.owner_id=auth.uid() and u.status='active'));

-- Keep provider license/registration numbers and owner account IDs out of public API reads.
drop policy "public sees approved pharmacy directory" on pharmacies;
create policy "pharmacy owner reads own profile" on pharmacies for select using(owner_id=auth.uid());
drop policy "public sees verified hospitals" on hospitals;
create policy "hospital owner reads own profile" on hospitals for select using(owner_id=auth.uid());
create view pharmacy_directory with (security_barrier=true) as
 select id,name,phone,address,area,verified_at from pharmacies where verification='approved';
create view hospital_directory with (security_barrier=true) as
 select id,name,phone,address,area,emergency_phone,services,verified_at from hospitals where verification='approved';
create view available_medicine_inventory with (security_barrier=true) as
 select i.id,i.quantity,i.price_paise,i.batch_number,i.expiry_date,i.pharmacy_id,i.medicine_id,i.updated_at,
  jsonb_build_object('id',p.id,'name',p.name,'area',p.area,'address',p.address) as pharmacy,
  jsonb_build_object('id',m.id,'name',m.name,'generic_name',m.generic_name,'strength',m.strength,'form',m.form,'requires_prescription',m.requires_prescription) as medicine
 from inventory i join pharmacies p on p.id=i.pharmacy_id join medicines m on m.id=i.medicine_id
 where p.verification='approved' and m.active and i.quantity>0 and i.expiry_date>=current_date;
grant select on pharmacy_directory,hospital_directory,available_medicine_inventory to anon,authenticated;
