// Límite simple de solicitudes por IP en memoria.
// En Vercel cada instancia tiene su propia memoria, así que frena ráfagas y
// abusos básicos; para un límite global se puede migrar a Upstash/Redis.

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();

  // Limpieza ocasional para no acumular IPs viejas.
  if (buckets.size > 5000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }
  bucket.count += 1;
  return { ok: bucket.count <= limit };
}
