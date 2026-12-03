-- La fase y el responsable de cada actividad del cronograma se pueden cambiar,
-- como el resto de sus datos (nunca el proyecto al que pertenece).
GRANT UPDATE (phase, responsible) ON project_stage TO team_energy_app;
--> statement-breakpoint
-- Solo estos responsables (o vacío). La aplicación muestra sus nombres.
ALTER TABLE project_stage ADD CONSTRAINT project_stage_responsible
  CHECK (responsible IN ('', 'team_energy', 'team_energy_cliente', 'cliente'));
