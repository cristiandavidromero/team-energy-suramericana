-- Permisos de referidos (ver 0001_permisos.sql).

-- Condiciones: el contenido no cambia; solo su estado.
GRANT SELECT, INSERT ON referral_terms TO team_energy_app;
--> statement-breakpoint
GRANT UPDATE (status, published_at, retired_at) ON referral_terms TO team_energy_app;
--> statement-breakpoint
GRANT SELECT, INSERT ON referral_application TO team_energy_app;
--> statement-breakpoint
GRANT UPDATE (status, reviewed_by, reviewed_at) ON referral_application TO team_energy_app;
--> statement-breakpoint
-- El código de un referidor no cambia.
GRANT SELECT, INSERT ON referrer TO team_energy_app;
--> statement-breakpoint
-- Aceptaciones e historiales: solo leer y agregar.
GRANT SELECT, INSERT ON referral_acceptance, referral_lead_event, referral_commission_event, referral_commission_adjustment TO team_energy_app;
--> statement-breakpoint
CREATE TRIGGER referral_acceptance_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON referral_acceptance
FOR EACH STATEMENT EXECUTE FUNCTION reject_change();
--> statement-breakpoint
CREATE TRIGGER referral_lead_event_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON referral_lead_event
FOR EACH STATEMENT EXECUTE FUNCTION reject_change();
--> statement-breakpoint
CREATE TRIGGER referral_commission_event_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON referral_commission_event
FOR EACH STATEMENT EXECUTE FUNCTION reject_change();
--> statement-breakpoint
CREATE TRIGGER referral_commission_adjustment_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON referral_commission_adjustment
FOR EACH STATEMENT EXECUTE FUNCTION reject_change();
--> statement-breakpoint
-- Prospectos: no cambian de referidor, de identificación ni de versión registrada.
GRANT SELECT, INSERT ON referral_lead TO team_energy_app;
--> statement-breakpoint
GRANT UPDATE (status, duplicate_of, modality, modality_reason, applied_terms_id, version, updated_at) ON referral_lead TO team_energy_app;
--> statement-breakpoint
-- Comisiones: no cambian de prospecto, de referidor, de versión ni de porcentaje.
GRANT SELECT, INSERT ON referral_commission TO team_energy_app;
--> statement-breakpoint
GRANT UPDATE (status, base_amount, amount, requested_by, requested_at, approved_by, approved_at, scheduled_on, paid_by, paid_on, payment_reference, version, updated_at) ON referral_commission TO team_energy_app;
