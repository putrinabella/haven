"use client";

import { t } from "@/shared/i18n";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { clearOfflineData } from "@/lib/query/offline";
import { clearQueryCache } from "@/lib/query/provider";
import { confirmAlert } from "@/shared/utils/showAlert";

export function useLogout() {
  const router = useRouter();

  const logout = async () => {
    const confirmed = await confirmAlert({
      title: t("Sign out?"),
      text: t("Are you sure you want to sign out of your account?"),
      confirmButtonText: "Sign out",
      confirmButtonColor: "error",
    });
    if (!confirmed) return;

    await authClient.signOut();
    // The offline copy is private household data: never leave it behind on the device.
    clearQueryCache();
    await clearOfflineData();
    router.push("/login");
    router.refresh();
  };

  return { logout };
}
