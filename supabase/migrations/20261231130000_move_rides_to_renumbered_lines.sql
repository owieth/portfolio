-- The 2027 timetable gave nine ridden lines a new id. `pnpm reconcile:data`
-- inserts the new lines and flags the old ones, but it never touches a ride, so
-- the rides are moved here. The pairs are those of
-- `rail/src/rides/renumbered.ts`, where the seeds moved.
--
-- Run the reconcile first. Without the new lines the foreign key refuses this
-- and nothing changes. A fresh database has no rides yet when it runs.

update public.rail_rides as ride
set line_id = renumbered.new_id
from (
  values
    ('fernverkehr:EC6', 'fernverkehr:EC:8500010-8501609'),
    ('fernverkehr:TGV-612B', 'fernverkehr:TGV:8500010-8503000'),
    ('brienz-rothorn-bahn-ag:CC-7', 'brienz-rothorn-bahn-ag:CC-T7'),
    ('fernverkehr:IR-VAE', 'fernverkehr:IR32'),
    ('fernverkehr:IRLEX', 'fernverkehr:IR42'),
    ('fernverkehr:IRLIX', 'fernverkehr:IR85'),
    ('gornergratbahn:CC-48', 'gornergratbahn:CC-R48'),
    ('rigi-bahnen-ag:CC-81', 'rigi-bahnen-ag:CC-R81'),
    ('rigi-bahnen-ag:CC-82', 'rigi-bahnen-ag:CC-R82')
) as renumbered (old_id, new_id)
where ride.line_id = renumbered.old_id;
