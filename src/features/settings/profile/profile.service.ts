import { resourceClient } from "@/shared/service/resourceClient";
import type { Profile } from "./profile.types";

/** REST client for /me/profile: the nickname and photo partners see. */
export const profileService = {
  get: () => resourceClient.get<Profile>("/me/profile"),
  update: (body: Partial<Omit<Profile, "id">>) =>
    resourceClient.send<Profile>("PATCH", "/me/profile", body),
};
