-- Permisos y reglas del portal de clientes (ver 0001_permisos.sql).
-- Los cambios se permiten columna por columna: la aplicación no puede pasar un
-- proyecto a otra empresa, ni un registro o un archivo a otro proyecto.

GRANT SELECT, INSERT ON organization, client_project, project_record, project_file TO team_energy_app;
--> statement-breakpoint
GRANT UPDATE (name, suspended_at) ON organization TO team_energy_app;
--> statement-breakpoint
GRANT UPDATE (name, schema_version, data, version, visible_at, schedule_visible_at, updated_at) ON client_project TO team_energy_app;
--> statement-breakpoint
GRANT UPDATE (schema_version, data, stage_id, version, visible_at, archived_at, updated_at) ON project_record TO team_energy_app;
--> statement-breakpoint
-- El contenido de una versión no cambia: solo su revisión y si el cliente la ve.
GRANT UPDATE (status, visible_at) ON project_file TO team_energy_app;
--> statement-breakpoint
-- Quitar a una persona o una asignación borra la relación. La auditoría conserva el cambio.
GRANT SELECT, INSERT, DELETE ON organization_member, project_assignment TO team_energy_app;
--> statement-breakpoint
GRANT SELECT, INSERT, DELETE ON project_stage TO team_energy_app;
--> statement-breakpoint
GRANT UPDATE (position, name, weight, progress, planned_start, planned_end, actual_start, actual_end) ON project_stage TO team_energy_app;
--> statement-breakpoint
-- Entregas de archivos: solo leer y agregar.
GRANT SELECT, INSERT ON project_file_access TO team_energy_app;
--> statement-breakpoint
CREATE TRIGGER project_file_access_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON project_file_access
FOR EACH STATEMENT EXECUTE FUNCTION reject_change();
