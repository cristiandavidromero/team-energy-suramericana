export type SentEmail = { to: string; subject: string; action: { url: string } };

/** Correos "enviados" durante las pruebas. */
export const outbox: SentEmail[] = [];
export const emailFailure = { enabled: false };
