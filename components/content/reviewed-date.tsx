import { formatReviewed } from "@/lib/content-files";

/** Fecha de revisión. En un borrador puede faltar. */
export function ReviewedDate({ date }: { date: string }) {
  return date ? <time dateTime={date}>{formatReviewed(date)}</time> : <>(sin fecha)</>;
}
