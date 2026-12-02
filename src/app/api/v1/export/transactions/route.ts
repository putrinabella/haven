import { z } from "zod";
import { transactionsCsv } from "@/server/backup";
import { defineRoute } from "@/server/route";
import { isoDate, timeZone } from "@/server/validation";

const query = z.object({ from: isoDate.optional(), to: isoDate.optional(), tz: timeZone.default("UTC") });

/** Transactions as a CSV download (Excel / Google Sheets). `from` inclusive, `to` exclusive. */
export const GET = defineRoute(
  { name: "export.transactions", auth: "household", query, rateLimit: { limit: 10, windowSeconds: 60 } },
  async ({ household, query }) => {
    const csv = await transactionsCsv(household, {
      from: query.from,
      to: query.to,
      tz: query.tz,
    });
    const day = new Date().toISOString().slice(0, 10);
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="haven-transactions-${day}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  },
);
