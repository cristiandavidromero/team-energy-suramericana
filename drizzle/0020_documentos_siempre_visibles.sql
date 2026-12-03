-- Documentos de los proyectos de clientes (3 de diciembre de 2026, pedido del usuario):
-- 1. Ya no tienen «tipo de documento»: se quita de los datos guardados.
UPDATE project_record SET data = data - 'categoria' WHERE kind = 'documento' AND data ? 'categoria';
--> statement-breakpoint
-- 2. El cliente los ve siempre: los que no están archivados y sus archivos revisados se muestran.
UPDATE project_record SET visible_at = now() WHERE kind = 'documento' AND archived_at IS NULL AND visible_at IS NULL;
--> statement-breakpoint
UPDATE project_file f SET visible_at = now()
  FROM project_record r
  WHERE r.project_id = f.project_id AND r.id = f.record_id
    AND r.kind = 'documento' AND f.status = 'disponible' AND f.visible_at IS NULL;
