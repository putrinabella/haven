export type FoodKind = "meal" | "drink" | "dessert" | "snack" | "home_cooked";

export interface FoodLog {
  id: string;
  dishName: string;
  placeName: string | null;
  placeId: string | null;
  kind: FoodKind;
  eatenOn: string;
  price: string | null;
  priceLevel: number | null;
  ratingHis: number | null;
  ratingHer: number | null;
  averageRating: number | null;
  isFavorite: boolean;
  tags: string[];
  photoUrl: string | null;
  note: string | null;
}
