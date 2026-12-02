-- Permisos del monitoreo (ver 0001_permisos.sql).

-- Una fuente no cambia de proyecto; solo su nombre, su equipo y si el cliente la ve.
GRANT SELECT, INSERT ON monitoring_source TO team_energy_app;
--> statement-breakpoint
GRANT UPDATE (name, provider, visible_at) ON monitoring_source TO team_energy_app;
--> statement-breakpoint
-- Cargas: solo leer y agregar.
GRANT SELECT, INSERT ON monitoring_import TO team_energy_app;
--> statement-breakpoint
CREATE TRIGGER monitoring_import_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON monitoring_import
FOR EACH STATEMENT EXECUTE FUNCTION reject_change();
--> statement-breakpoint
-- Lecturas: no se borran ni cambian de fuente o de día. Un valor solo se reemplaza con otra carga.
GRANT SELECT, INSERT ON monitoring_reading TO team_energy_app;
--> statement-breakpoint
GRANT UPDATE (energy_wh, import_id, updated_at) ON monitoring_reading TO team_energy_app;
