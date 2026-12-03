-- Eliminar un registro de un proyecto de cliente (3 de diciembre de 2026,
-- pedido del usuario): un documento, trámite, certificación, equipo, garantía,
-- foto o visita, con todas las versiones de sus archivos y su registro de
-- descargas. Devuelve dónde estaban los archivos para borrarlos del almacén.
-- La auditoría conserva que existió.
CREATE OR REPLACE FUNCTION delete_project_record(p_project uuid, p_record uuid)
RETURNS TABLE (file_storage private_storage, file_key text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM project_record WHERE project_id = p_project AND id = p_record) THEN
    RAISE EXCEPTION 'No existe ese registro en el proyecto' USING ERRCODE = 'P0002';
  END IF;
  PERFORM set_config('team_energy.borrado', 'si', true);
  RETURN QUERY SELECT f.storage, f.storage_key FROM project_file f
    WHERE f.project_id = p_project AND f.record_id = p_record;
  DELETE FROM project_file_access a USING project_file f
    WHERE a.project_id = p_project AND a.file_id = f.id AND f.project_id = p_project AND f.record_id = p_record;
  DELETE FROM project_file WHERE project_id = p_project AND record_id = p_record;
  DELETE FROM project_record WHERE project_id = p_project AND id = p_record;
  PERFORM set_config('team_energy.borrado', '', true);
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION delete_project_record(uuid, uuid) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION delete_project_record(uuid, uuid) TO team_energy_app;
