-- Borrado de cuentas, empresas, proyectos de clientes y contenidos del sitio.
--
-- Cuentas (lib/server/users.ts, deleteUser): no se borra la fila, que usan la
-- auditoría y el historial. Se quitan el acceso, los roles, las empresas y el
-- correo. Para quitar la contraseña hace falta borrar en auth_account.
GRANT DELETE ON auth_account TO team_energy_app;
--> statement-breakpoint

-- Las tablas que solo permiten agregar registros siguen igual para la
-- aplicación. Solo dejan borrar a las funciones de abajo: corren como dueñas de
-- las tablas y marcan la transacción. La auditoría nunca se borra.
CREATE OR REPLACE FUNCTION reject_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE'
    AND TG_TABLE_NAME <> 'audit_event'
    AND current_setting('team_energy.borrado', true) = 'si'
    AND current_user = (SELECT tableowner FROM pg_tables WHERE schemaname = TG_TABLE_SCHEMA AND tablename = TG_TABLE_NAME)
  THEN
    RETURN NULL;
  END IF;
  RAISE EXCEPTION 'La tabla % solo permite agregar registros', TG_TABLE_NAME;
END;
$$;
--> statement-breakpoint

-- Proyecto de un cliente con todo lo suyo: etapas, registros, archivos y su
-- historial de descargas, soporte y lecturas de generación. Nunca uno con
-- pagos: los pagos no se borran (se corrigen con una anulación). Devuelve los
-- archivos guardados, para borrarlos del almacén después de confirmar.
-- El servicio (lib/server/organizations.ts) comprueba antes el permiso.
CREATE FUNCTION delete_client_project(p_project uuid)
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
  DELETE FROM project_record WHERE project_id = p_project;
  DELETE FROM project_stage WHERE project_id = p_project;
  DELETE FROM project_assignment WHERE project_id = p_project;
  DELETE FROM client_project WHERE id = p_project;
  PERFORM set_config('team_energy.borrado', '', true);
END;
$$;
--> statement-breakpoint

-- Empresa sin proyectos: sus usuarios pierden el acceso a ella (las cuentas
-- quedan) y se borran sus invitaciones.
CREATE FUNCTION delete_organization(p_organization uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM client_project WHERE organization_id = p_organization) THEN
    RAISE EXCEPTION 'La empresa tiene proyectos' USING ERRCODE = 'P0001', HINT = 'empresa_con_proyectos';
  END IF;
  DELETE FROM organization_member WHERE organization_id = p_organization;
  DELETE FROM invitation WHERE organization_id = p_organization;
  DELETE FROM organization WHERE id = p_organization;
END;
$$;
--> statement-breakpoint

-- Contenido de una colección con todas sus versiones y direcciones anteriores.
-- Sus fotos y videos quedan en la biblioteca. El servicio (lib/server/content.ts)
-- solo lo permite si el público no lo ve.
CREATE FUNCTION delete_content_entry(p_entry uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  PERFORM set_config('team_energy.borrado', 'si', true);
  UPDATE content_entry
    SET draft_revision_id = NULL, submitted_revision_id = NULL, published_revision_id = NULL
    WHERE id = p_entry;
  DELETE FROM content_revision_media
    WHERE revision_id IN (SELECT id FROM content_revision WHERE entry_id = p_entry);
  DELETE FROM content_redirect WHERE entry_id = p_entry;
  DELETE FROM content_revision WHERE entry_id = p_entry;
  DELETE FROM content_entry WHERE id = p_entry;
  PERFORM set_config('team_energy.borrado', '', true);
END;
$$;
--> statement-breakpoint

REVOKE ALL ON FUNCTION delete_client_project(uuid), delete_organization(uuid), delete_content_entry(uuid) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION delete_client_project(uuid), delete_organization(uuid), delete_content_entry(uuid) TO team_energy_app;
