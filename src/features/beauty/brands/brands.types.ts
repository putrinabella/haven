export interface Brand {
  id: string;
  name: string;
  /** Optional purchase link (official store or a product page). */
  storeUrl: string | null;
  productCount: number;
  wishlistCount: number;
}
