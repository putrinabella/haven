import { resourceClient } from "@/shared/service/resourceClient";
import type { Settings, SettingsPatch } from "./preferences.types";

/** REST client for /me/settings: look, language and which reminders to send. */
export const preferencesService = {
  get: () => resourceClient.get<Settings>("/me/settings"),
  update: (body: SettingsPatch) =>
    resourceClient.send<Settings>("PATCH", "/me/settings", body),
};
