"use client";

import { t } from "@/shared/i18n";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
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
    router.push("/login");
    router.refresh();
  };

  return { logout };
}
