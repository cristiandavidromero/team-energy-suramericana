-- Permisos de pagos y soporte (ver 0001_permisos.sql y 0006_permisos_portal.sql).

-- Quién de la empresa ve los pagos, y si el proyecto los muestra.
GRANT UPDATE (can_see_payments) ON organization_member TO team_energy_app;
--> statement-breakpoint
GRANT UPDATE (payments_visible_at) ON client_project TO team_energy_app;
--> statement-breakpoint
-- Pagos: solo leer y agregar. Un error se corrige con un movimiento que lo anula.
GRANT SELECT, INSERT ON payment_entry TO team_energy_app;
--> statement-breakpoint
CREATE TRIGGER payment_entry_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON payment_entry
FOR EACH STATEMENT EXECUTE FUNCTION reject_change();
--> statement-breakpoint
-- Casos: no cambian de proyecto ni de autor.
GRANT SELECT, INSERT ON support_case TO team_energy_app;
--> statement-breakpoint
GRANT UPDATE (priority, status, assignee_id, version, updated_at) ON support_case TO team_energy_app;
--> statement-breakpoint
-- Historial de los casos: solo leer y agregar.
GRANT SELECT, INSERT ON support_event TO team_energy_app;
--> statement-breakpoint
CREATE TRIGGER support_event_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON support_event
FOR EACH STATEMENT EXECUTE FUNCTION reject_change();
