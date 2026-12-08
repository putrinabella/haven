import { createCrudService } from "@/shared/service/createCrudService";
import type { Asset, AssetDetail, AssetList } from "./assets.types";

const crud = createCrudService<Asset>("/assets");

/** REST client for /assets. */
export const assetsService = {
  ...crud,
  list: (params: { today: string; tz: string }) =>
    crud.getAll<AssetList>(params),
  /** Finds the asset a scanned label (HAV-0003) points to. */
  byCode: (code: string, today: string) =>
    crud.get<Asset>(`/by-code/${encodeURIComponent(code)}`, { today }),
  /** One asset with its service history. */
  detail: (id: string, today: string) =>
    crud.get<AssetDetail>(`/${encodeURIComponent(id)}`, { today }),
  addService: (id: string, body: unknown) =>
    crud.action("POST", `/${encodeURIComponent(id)}/services`, body),
  removeService: (id: string, serviceId: string) =>
    crud.action(
      "DELETE",
      `/${encodeURIComponent(id)}/services/${encodeURIComponent(serviceId)}`,
    ),
};
