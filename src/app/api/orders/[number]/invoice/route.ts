import { getPublicInvoice } from "@/server/buyer";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/orders/[number]/invoice">,
) {
  const { number } = await params;
  const invoice = await getPublicInvoice(number);
  if (!invoice) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(invoice.bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${invoice.filename}"`,
      "Content-Length": String(invoice.bytes.length),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
