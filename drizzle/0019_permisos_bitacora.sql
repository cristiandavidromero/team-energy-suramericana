-- Bitácora de obra (lib/server/work-log.ts): el gestor asignado agrega y quita
-- registros. No se cambian: para corregir uno, se borra y se agrega de nuevo.
GRANT SELECT, INSERT, DELETE ON work_log TO team_energy_app;
--> statement-breakpoint

-- Al eliminar un proyecto, también se borra su bitácora.
CREATE OR REPLACE FUNCTION delete_client_project(p_project uuid)
RETURNS TABLE (file_storage private_storage, file_key text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM payment_entry WHERE project_id = p_project) THEN
    RAISE EXCEPTION 'El proyecto tiene pagos registrados' USING ERRCODE = 'P0001', HINT = 'proyecto_con_pagos';
  END IF;
  PERFORM set_config('team_energy.borrado', 'si', true);
  RETURN QUERY SELECT f.storage, f.storage_key FROM project_file f WHERE f.project_id = p_project;
  DELETE FROM project_file_access WHERE project_id = p_project;
  DELETE FROM project_file WHERE project_id = p_project;
  DELETE FROM monitoring_reading WHERE project_id = p_project;
  DELETE FROM monitoring_import WHERE project_id = p_project;
  DELETE FROM monitoring_source WHERE project_id = p_project;
  DELETE FROM support_event WHERE project_id = p_project;
  DELETE FROM support_case WHERE project_id = p_project;
  DELETE FROM work_log WHERE project_id = p_project;
  DELETE FROM project_record WHERE project_id = p_project;
  DELETE FROM project_stage WHERE project_id = p_project;
  DELETE FROM project_assignment WHERE project_id = p_project;
  DELETE FROM client_project WHERE id = p_project;
  PERFORM set_config('team_energy.borrado', '', true);
END;
$$;
