import { codigoValido, requiereCodigo } from "@/lib/servidor";

export const dynamic = "force-dynamic";

export function GET(req: Request) {
  const codigo = decodeURIComponent(req.headers.get("x-codigo") ?? "");
  return Response.json({ requerido: requiereCodigo(), valido: codigoValido(codigo) });
}
