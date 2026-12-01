-- Permisos del usuario de la aplicación (team_energy_app). Lo crea scripts/db/migrate-database.ts.
-- Regla: solo lo necesario, tabla por tabla. Una tabla nueva no tiene permisos hasta agregarlos en otra migración.

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
--> statement-breakpoint
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, team_energy_app;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO team_energy_app;
--> statement-breakpoint
-- Las cuentas se bloquean, no se borran.
GRANT SELECT, INSERT, UPDATE ON auth_user, auth_account, invitation TO team_energy_app;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON auth_session, auth_verification, auth_two_factor, auth_rate_limit, rate_counter TO team_energy_app;
--> statement-breakpoint
GRANT SELECT, INSERT, DELETE ON user_role TO team_energy_app;
--> statement-breakpoint
-- Auditoría: solo leer y agregar.
GRANT SELECT, INSERT ON audit_event TO team_energy_app;
--> statement-breakpoint
-- Segunda barrera: tampoco el dueño de la base la cambia o borra por error.
CREATE FUNCTION reject_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'La tabla % solo permite agregar registros', TG_TABLE_NAME;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER audit_event_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON audit_event
FOR EACH STATEMENT EXECUTE FUNCTION reject_change();
