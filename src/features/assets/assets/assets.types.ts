export type AssetCategory =
  "electronics" | "kitchen" | "gadget" | "furniture" | "vehicle" | "other";
export type WarrantyStatus = "none" | "active" | "expiring" | "expired";
export interface Asset {
  id: string;
  code: string;
  codeNumber: number;
  name: string;
  brandModel: string | null;
  category: AssetCategory;
  location: string | null;
  purchasedOn: string;
  price: string | null;
  store: string | null;
  warrantyMonths: number | null;
  serialNumber: string | null;
  serviceIntervalMonths: number | null;
  note: string | null;
  photoUrl: string | null;
  lastServicedOn: string | null;
  warranty: {
    status: WarrantyStatus;
    endsOn: string | null;
    daysLeft: number | null;
  } | null;
  nextServiceOn: string | null;
  daysUntilService: number | null;
}
export interface Service {
  id: string;
  assetId: string;
  kind: "routine" | "repair" | "part_replacement" | "cleaning" | "other";
  servicedOn: string;
  cost: string | null;
  provider: string | null;
  note: string | null;
  transactionId: string | null;
}
export interface AssetDetail extends Asset {
  services: Service[];
  serviceCount: number;
  serviceCost: string;
}
export interface AssetList {
  summary: {
    count: number;
    totalValue: string;
    warrantyActive: number;
    warrantyExpiring: number;
    serviceDue: number;
  };
  items: Asset[];
}
