-- Dedicated PostgreSQL 15+ database. Apply once as migration owner.
begin;
create table customers(
 id uuid primary key default gen_random_uuid(), name text not null check(length(trim(name)) between 2 and 100),
 email text not null check(email ~ '^[^ @]+@[^ @]+\.[^ @]+$'), mobile text not null check(mobile ~ '^\+?[0-9 ]{8,18}$'),
 created timestamptz not null default now());
create index customer_email on customers(lower(email));
create table packages(
 id text primary key check(id ~ '^[a-z0-9-]+$'), name text unique not null, country text not null,
 image text not null, year int not null check(year between 2027 and 2099), description text not null,
 nights int not null check(nights between 1 and 365), price bigint not null check(price between 1 and 100000000),
 deposit bigint check(deposit between 1 and price), threshold int not null check(threshold>0),
 discount int not null check(discount between 0 and 99), supplement bigint not null check(supplement between 0 and 10000000),
 transport text not null, includes text not null, excludes text not null,published boolean not null default false);
create table departures(
 id uuid primary key default gen_random_uuid(), package_id text references packages not null,
 travel_date date not null, capacity int not null check(capacity>0),
 reserved int not null default 0 check(reserved between 0 and capacity),unique(package_id,travel_date),unique(id,package_id,travel_date));
create sequence reference_seq;
create table submissions(
 submission uuid primary key, ref text unique not null, customer_id uuid not null references customers,
 kind text not null check(kind in ('booking','transport','enquiry')), created timestamptz default now() not null);
create table bookings(
 ref text primary key references submissions(ref),package_id text not null references packages,travel_date date not null,departure_id uuid,
 foreign key(departure_id,package_id,travel_date) references departures(id,package_id,travel_date),
 guests int not null check(guests between 1 and 999),rooms int not null check(rooms between 0 and guests), stay text not null,
 notes text,internal text, snapshot jsonb not null, total bigint not null check(total>0),deposit bigint check(deposit between 1 and total),
 status text not null default 'Pending' check(status in ('Pending','Awaiting payment','Confirmed','Completed','Cancelled','Declined')),
 check(status not in ('Confirmed','Completed') or departure_id is not null));
create index booking_departure on bookings(package_id,travel_date,status);
create table booking_travellers(id uuid primary key default gen_random_uuid(),ref text not null references bookings,name text not null,room text);
create table payments(
 reference text primary key check(trim(reference)<>''),ref text not null references bookings,amount bigint not null check(amount<>0),
 method text not null,notes text,payment_date date not null,recorded_by text not null,recorded_at timestamptz default now(),
 verified_by text,verified_at timestamptz,check((verified_by is null)=(verified_at is null)),check((amount<0)=(method='Refund')));
create unique index payment_key on payments(lower(trim(reference)));
create index payment_booking on payments(ref);
create table invoices(number bigint generated always as identity primary key,ref text not null references bookings,snapshot jsonb not null,issued timestamptz default now());
create table receipts(number bigint generated always as identity primary key,ref text not null references bookings,snapshot jsonb not null,issued timestamptz default now());
create table transport_requests(ref text primary key references submissions(ref),details jsonb not null,status text default 'Pending');
create table custom_enquiries(ref text primary key references submissions(ref),details jsonb not null,status text default 'Pending');
create table notification_events(id bigint generated always as identity primary key,ref text not null references submissions(ref),audience text not null, sent timestamptz,attempts int default 0,unique(ref,audience));
create index pending_delivery on notification_events(id) where sent is null;
create table audit_logs(id bigint generated always as identity primary key,actor text not null,action text not null,ref text,at timestamptz default now());

create function submit_request(k text,d jsonb) returns jsonb language plpgsql as $$
declare
 sid uuid:=(d->>'submission')::uuid; r text; c uuid; travel date:=(d->>'date')::date;
 n int:=(d->>'count')::int; rooms int:=coalesce((d->>'rooms')::int,0);
 p packages; dep departures; base bigint; reduction bigint; extra bigint; payload jsonb;
begin
 if sid is null or octet_length(d::text)>8192 then raise exception 'invalid payload'; end if;
 perform pg_advisory_xact_lock(hashtextextended(sid::text,0));
 select ref into r from submissions where submission=sid and kind=k;
 if r is null then
  if (d->>'consent') is distinct from 'on' or travel is null or travel<current_date or n is null or n not between 1 and 999
    or length(regexp_replace(d->>'mobile','[^0-9]','','g'))<8 then raise exception 'invalid request'; end if;
  insert into customers(name,email,mobile) values(trim(d->>'name'),lower(trim(d->>'email')),d->>'mobile') returning id into c;
  r:='ADT-'||extract(year from travel)::int||'-'||to_char(nextval('reference_seq'),'FM99999990000');
  insert into submissions(submission,ref,customer_id,kind) values(sid,r,c,k);
  if k='booking' then
   select * into strict p from packages where id=d->>'packageId' and published and year=extract(year from travel) for share;
   select * into dep from departures where package_id=p.id and travel_date=travel for update;
   if found and n+dep.reserved>dep.capacity then raise exception 'insufficient seats'; end if;
   base:=p.price*n;
   reduction:=case when n>=p.threshold then round(base*p.discount/100.0) else 0 end;
   extra:=rooms*p.supplement*p.nights;
   insert into bookings(ref,package_id,travel_date,departure_id,guests,rooms,stay,notes,snapshot,total,deposit)
   values(r,p.id,travel,dep.id,n,rooms,d->>'stay',d->>'notes',jsonb_build_object('package',to_jsonb(p),'base',base,'discount',reduction,'extra',extra),base-reduction+extra,n*p.deposit);
  else
   if coalesce(trim(d->>'destination'),'')='' then raise exception 'destination required'; end if;
   payload:=jsonb_build_object('date',travel,'count',n,'destination',d->>'destination','notes',d->>'notes');
   if k='transport' then
    if coalesce(d->>'from','')='' or coalesce(d->>'luggage','')='' or (d->>'time')::time is null or coalesce(d->>'journey','') not in ('Return','One-way')
      or (d->>'journey'='Return' and coalesce((d->>'back')::timestamp<=travel+(d->>'time')::time,true)) then raise exception 'invalid transport';end if;
    insert into transport_requests(ref,details) values(r,payload||jsonb_build_object('from',d->>'from','time',d->>'time','luggage',d->>'luggage','journey',d->>'journey','back',d->>'back'));
   else
    if coalesce((d->>'duration')::int,0)<1 or coalesce(d->>'interests','')='' then raise exception 'invalid enquiry';end if;
    insert into custom_enquiries(ref,details) values(r,payload||jsonb_build_object('duration',d->>'duration','interests',d->>'interests','budget',d->>'budget','stay',d->>'stay'));
   end if;
  end if;
  insert into notification_events(ref,audience) values(r,'desk'),(r,'customer');
  insert into audit_logs(actor,action,ref) values('public',k,r);
 end if;
 return jsonb_build_object('ref',r,'submission',sid,'persisted',true,'status','Pending');
end $$;

create function net_paid(r text) returns bigint language sql as $$
 select coalesce(sum(amount),0)::bigint from payments where ref=r and verified_at is not null $$;

create function record_payment(r text,code text,cents bigint,method_name text,day_paid date,memo text,actor text) returns void language plpgsql as $$
declare b bookings;
begin
 select * into strict b from bookings where ref=r for update;
 if b.status in ('Declined','Cancelled') or day_paid>current_date or net_paid(r)+cents not between 0 and b.total then raise exception 'invalid transaction';end if;
 insert into payments(reference,ref,amount,method,payment_date,notes,recorded_by) values(code,r,cents,method_name,day_paid,memo,actor);
 insert into audit_logs(actor,action,ref) values(actor,'record '||code,r);
end $$;

create function verify_payment(code text,actor text) returns void language plpgsql as $$
declare t payments;b bookings;net bigint;
begin
 select * into strict t from payments where reference=code and verified_at is null for update;
 select * into strict b from bookings where ref=t.ref for update;
 net:=net_paid(b.ref)+t.amount;
 if b.status in ('Declined','Cancelled') or net not between 0 and b.total then raise exception 'invalid balance'; end if;
 update payments set verified_at=now(),verified_by=actor where reference=code;
 if b.status in ('Confirmed','Completed') and net<b.deposit then
  update departures set reserved=reserved-b.guests where id=b.departure_id;
  update bookings set status='Awaiting payment' where ref=b.ref;
 end if;
 insert into audit_logs(actor,action,ref) values(actor,'verify '||code,b.ref);
end $$;

create function change_status(r text,target text,available boolean,actor text) returns void language plpgsql as $$
declare b bookings;dep uuid;
begin
 select * into strict b from bookings where ref=r for update;
 if b.status in ('Cancelled','Completed','Declined') or b.status=target then raise exception 'closed or unchanged';end if;
 if target='Confirmed' then
  if available is not true or b.deposit is null or net_paid(r)<b.deposit then raise exception 'availability and deposit required';end if;
  update departures set reserved=reserved+b.guests where package_id=b.package_id and travel_date=b.travel_date and reserved+b.guests<=capacity returning id into strict dep;
  update bookings set departure_id=dep where ref=r;
 elsif target='Completed' then
  if b.status<>'Confirmed' or net_paid(r)<>b.total then raise exception 'not eligible';end if;
 else
  if target in ('Declined','Cancelled') and net_paid(r)<>0 then raise exception 'resolve funds';end if;
  if b.status='Confirmed' then update departures set reserved=reserved-b.guests where id=b.departure_id;end if;
 end if;
 update bookings set status=target where ref=r;
 insert into audit_logs(actor,action,ref) values(actor,b.status||' to '||target,r);
end $$;
revoke execute on all functions in schema public from public;
commit;
