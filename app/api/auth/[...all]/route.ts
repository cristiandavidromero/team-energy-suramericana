import { handleAuthRequest } from "@/lib/server/auth-handler";

export function POST(request: Request) {
  return handleAuthRequest(request);
}
