-- La biblioteca permite eliminar para siempre un archivo subido que ningún
-- contenido usa en ninguna versión (lib/server/media.ts, deleteMedia). La
-- relación content_revision_media impide borrar uno que sí se usa.
GRANT DELETE ON media_asset TO team_energy_app;
