/** What emptying the trash did: rows erased per table, and tables kept because live rows still use them. */
export interface PurgeResult {
  purged: Record<string, number>;
  blocked: { table: string; reason: string }[];
}
