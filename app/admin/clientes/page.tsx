import { redirect } from "next/navigation";

import { managedPath } from "@/lib/portal/paths";

// Los clientes ahora se gestionan desde cada proyecto (pestaña «Acceso del cliente»).
export default function ClientsPage() {
  redirect(managedPath());
}
