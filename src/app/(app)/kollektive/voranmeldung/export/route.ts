import { auth } from "@/auth";
import { listPreregistrations } from "@/db/collectives";
import { getCurrentEdition } from "@/db/editions";
import { findMemberById } from "@/db/members";
import { preregistrationsCsv } from "@/lib/collectives/preregistration-csv";
import { todayInBerlin } from "@/lib/dday";

/**
 * CSV of all preregistrations of the current edition (spec 037). Signed-in,
 * active members only; the proxy checks the cookie, this checks the member.
 */
export async function GET() {
  const session = await auth();
  const member = session?.memberId ? await findMemberById(session.memberId) : undefined;
  if (!member?.active) {
    return new Response("Kein Zugriff.", { status: 401 });
  }
  const edition = await getCurrentEdition();
  if (!edition) {
    return new Response("Es gibt keine aktuelle Ausgabe.", { status: 404 });
  }
  const csv = preregistrationsCsv(await listPreregistrations(edition.id));
  const filename = `kollektive-voranmeldung-kp27-${todayInBerlin(new Date())}.csv`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
