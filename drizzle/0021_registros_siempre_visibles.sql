-- Proyectos de clientes (3 de diciembre de 2026, pedido del usuario): el
-- cliente ve siempre todo lo que se carga en cada pestaña (legalización,
-- certificaciones, equipos, garantías, fotos y mantenimiento), igual que los
-- documentos. Los que no están archivados y sus archivos revisados se muestran.
UPDATE project_record SET visible_at = now() WHERE archived_at IS NULL AND visible_at IS NULL;
--> statement-breakpoint
UPDATE project_file f SET visible_at = now()
  FROM project_record r
  WHERE r.project_id = f.project_id AND r.id = f.record_id
    AND r.archived_at IS NULL AND f.status = 'disponible' AND f.visible_at IS NULL;
