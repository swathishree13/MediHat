 -- Coordinates are chosen by provider users on the map, not copied from geocoder output.
alter table pharmacies add column latitude double precision, add column longitude double precision;
alter table pharmacies add constraint pharmacies_valid_coordinates check(
 (latitude is null and longitude is null) or (latitude is not null and longitude is not null and latitude between -90 and 90 and longitude between -180 and 180));
alter table hospitals add column latitude double precision, add column longitude double precision;
alter table hospitals add constraint hospitals_valid_coordinates check(
 (latitude is null and longitude is null) or (latitude is not null and longitude is not null and latitude between -90 and 90 and longitude between -180 and 180));

create or replace view pharmacy_directory with (security_barrier=true) as
 select id,name,phone,address,area,verified_at,latitude,longitude from pharmacies where verification='approved';
create or replace view hospital_directory with (security_barrier=true) as
 select id,name,phone,address,area,emergency_phone,services,verified_at,latitude,longitude from hospitals where verification='approved';
create or replace view available_medicine_inventory with (security_barrier=true) as
 select i.id,i.quantity,i.price_paise,i.batch_number,i.expiry_date,i.pharmacy_id,i.medicine_id,i.updated_at,
  jsonb_build_object('id',p.id,'name',p.name,'area',p.area,'address',p.address,'latitude',p.latitude,'longitude',p.longitude) as pharmacy,
  jsonb_build_object('id',m.id,'name',m.name,'generic_name',m.generic_name,'strength',m.strength,'form',m.form,'requires_prescription',m.requires_prescription) as medicine
 from inventory i join pharmacies p on p.id=i.pharmacy_id join medicines m on m.id=i.medicine_id
 where p.verification='approved' and m.active and i.quantity>0 and i.expiry_date>=current_date;
