create table vehicle_entry (
                               id serial,
                               plate text not null,
                               owner_first_name text not null,
                               owner_last_name text not null,
                               owner_phone text,
                               owner_email text,
                               brand text not null,
                               model text not null,
                               production_year int,
                               entry_date date not null,
                               work_start_date date,
                               work_end_date date,
                               pickup_date date,
                               status text not null default 'ARRIVATO',
                               constraint pk_vehicle_entry primary key (id),
                               constraint ck_vehicle_entry_status check (status in ('ARRIVATO','ACCETTATO','IN_LAVORAZIONE','PRONTO','RITIRATO')),
                               constraint ck_vehicle_entry_dates check (
                                   (work_start_date is null or work_start_date >= entry_date)
                                       and (work_end_date is null or (work_start_date is not null and work_end_date >= work_start_date))
                                       and (pickup_date is null or (work_end_date is not null and pickup_date >= work_end_date))
                                   )
);

create table vehicle_status_history (
                                        id serial,
                                        vehicle_entry_id int not null,
                                        old_status text,
                                        new_status text not null,
                                        changed_at timestamp not null default now(),
                                        constraint pk_vehicle_status_history primary key (id),
                                        constraint fk_vehicle_status_history_entry foreign key (vehicle_entry_id) references vehicle_entry(id)
);

create index idx_vehicle_entry_plate on vehicle_entry(plate);
create unique index uq_vehicle_entry_open_plate on vehicle_entry(plate) where status <> 'RITIRATO';