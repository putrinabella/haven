export interface Place {
  id: string;
  name: string;
  cuisine: string | null;
  area: string | null;
  mustTry: string | null;
  status: "want_to_visit" | "visited";
  isFavorite: boolean;
  visitedAt: string | null;
}
