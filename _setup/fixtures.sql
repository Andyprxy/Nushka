-- Disposable test database only. Dates, capacities and deposits are examples.
insert into packages(id,name,country,image,year,description,nights,price,deposit,threshold,discount,supplement,transport,includes,excludes,published) values
('maputo-ponta','Maputo & Ponta D’Ouro','Mozambique','ponta',2027,'City and coast',2,385000,50000,10,5,75000,'To confirm','Shared room basis','On quotation',true),
('maputo-bilene','Maputo & Bilene','Mozambique','bilene',2027,'Lagoon escape',2,485000,75000,10,5,75000,'To confirm','Shared room basis','On quotation',true),
('mozambique-trio','Maputo, Ponta D’Ouro & Bilene','Mozambique','coast',2027,'Three stops',3,550000,100000,10,5,75000,'To confirm','Shared room basis','On quotation',true);
insert into departures(package_id,travel_date,capacity) select id,'2027-02-12',10 from packages;
