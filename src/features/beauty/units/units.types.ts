export interface Unit {
  id: string;
  productId: string;
  status: "backup" | "opened" | "finished" | "expired" | "discarded";
  purchaseDate: string | null;
  expiryDate: string | null;
  openedDate: string | null;
  paoMonths: number | null;
  paoExpiresOn: string | null;
  price: string | null;
  batch: string | null;
  note: string | null;
}
