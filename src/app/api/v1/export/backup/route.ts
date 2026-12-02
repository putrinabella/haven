import { householdBackup } from "@/server/backup";
import { defineRoute } from "@/server/route";

/** Everything the caller can see in the household, as one JSON file. */
export const GET = defineRoute(
  { name: "export.backup", auth: "household", rateLimit: { limit: 5, windowSeconds: 300 } },
  async ({ household }) => {
    const backup = await householdBackup(household);
    const day = backup.exportedAt.slice(0, 10);
    return new Response(JSON.stringify(backup, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="haven-backup-${day}.json"`,
        "Cache-Control": "no-store",
      },
    });
  },
);
