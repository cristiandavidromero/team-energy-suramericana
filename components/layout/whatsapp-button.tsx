import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { whatsappUrl, type Company } from "@/lib/company";

/** Acceso flotante a WhatsApp. Sin JavaScript de cliente. */
export function WhatsAppButton({ company }: { company: Company }) {
  return (
    <a
      href={whatsappUrl(company)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escríbanos por WhatsApp (se abre en una pestaña nueva)"
      className="group fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 inline-flex size-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_10px_30px_-8px_rgb(7_21_53/0.55)] transition-transform duration-300 ease-out-quart hover:-translate-y-0.5 sm:right-6 sm:bottom-6"
    >
      <WhatsAppIcon className="size-7" />
      <span className="pointer-events-none absolute right-full mr-3 hidden translate-x-1 rounded-sm bg-navy-900 px-3 py-1.5 text-sm font-medium whitespace-nowrap opacity-0 transition duration-200 group-hover:translate-x-0 group-hover:opacity-100 md:block">
        ¿Hablamos?
      </span>
    </a>
  );
}
