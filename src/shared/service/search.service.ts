import { resourceClient } from "./resourceClient";

export interface SearchHit {
  type: string;
  id: string;
  title: string;
  subtitle: string | null;
}

/** REST client for /search: one box across every module. */
export const searchService = {
  find: (q: string) =>
    resourceClient.get<{ hits: SearchHit[] }>("/search", { q }),
};
