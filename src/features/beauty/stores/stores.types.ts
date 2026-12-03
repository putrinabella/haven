export interface Store {
  id: string;
  name: string;
  kind:
    | "official_online"
    | "beauty_retailer"
    | "local_drugstore"
    | "marketplace"
    | "other";
  platform: string | null;
  note: string | null;
  productCount: number;
  wishlistCount: number;
}
