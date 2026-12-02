-- Permisos y reglas de las tablas de contenido (ver 0001_permisos.sql).

GRANT SELECT, INSERT, UPDATE ON content_entry, media_asset TO team_energy_app;
--> statement-breakpoint
-- Las revisiones y sus archivos solo se agregan. Publicar o restaurar cambia el contenido, no sus revisiones.
GRANT SELECT, INSERT ON content_revision, content_revision_media TO team_energy_app;
--> statement-breakpoint
-- Una dirección anterior se puede quitar si el mismo contenido vuelve a usarla.
GRANT SELECT, INSERT, DELETE ON content_redirect TO team_energy_app;
--> statement-breakpoint
CREATE TRIGGER content_revision_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON content_revision
FOR EACH STATEMENT EXECUTE FUNCTION reject_change();
--> statement-breakpoint
CREATE TRIGGER content_revision_media_append_only BEFORE UPDATE OR DELETE OR TRUNCATE ON content_revision_media
FOR EACH STATEMENT EXECUTE FUNCTION reject_change();
--> statement-breakpoint
-- El borrador, la revisión enviada y la publicada siempre son del mismo contenido.
ALTER TABLE content_entry
  ADD CONSTRAINT content_entry_draft_fk FOREIGN KEY (id, draft_revision_id) REFERENCES content_revision (entry_id, id),
  ADD CONSTRAINT content_entry_submitted_fk FOREIGN KEY (id, submitted_revision_id) REFERENCES content_revision (entry_id, id),
  ADD CONSTRAINT content_entry_published_fk FOREIGN KEY (id, published_revision_id) REFERENCES content_revision (entry_id, id);
