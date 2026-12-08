import { createCrudService } from "@/shared/service/createCrudService";
import type { Profile, ProfileInput } from "./profile.types";

const crud = createCrudService<Profile, ProfileInput>("/cycle/profile");

/** REST client for /cycle/profile: one profile per household, so no ids. */
export const profileService = {
  ...crud,
  /** null while nobody tracks a cycle yet. */
  getCurrent: () => crud.get<Profile | null>(),
  /** Starts tracking, or saves the settings. */
  save: (body: ProfileInput) => crud.action<Profile>("PUT", "", body),
  /** Stops tracking and deletes every cycle record. */
  stop: () => crud.action<void>("DELETE"),
};
