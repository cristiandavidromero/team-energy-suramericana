/** Códigos de recuperación. Solo se muestran una vez, al crearlos. */
export function BackupCodes({ codes }: { codes: string[] }) {
  return (
    <div>
      <p className="leading-relaxed text-muted-foreground">
        Sirven para ingresar si pierde el celular. Cada uno funciona una sola vez.{" "}
        <strong className="text-foreground">No se volverán a mostrar:</strong> guárdelos en un lugar seguro,
        fuera del celular.
      </p>
      <ul translate="no" className="mt-5 grid grid-cols-2 gap-x-6 gap-y-2 rounded-md bg-card p-5 font-mono">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
    </div>
  );
}
