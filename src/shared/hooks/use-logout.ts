"use client";

import { t } from "@/shared/i18n";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { showAlert } from "@/shared/components/Swal";

export function useLogout() {
  const router = useRouter();

  const logout = async () => {
    const confirmed = await showAlert({
      title: t("Sign out?"),
      text: t("Are you sure you want to sign out of your account?"),
      icon: "warning",
      showCancelButton: true,
      showConfirmButton: true,
      confirmButtonText: t("Sign out"),
      cancelButtonText: t("Cancel"),
      danger: true,
    });
    if (!confirmed) return;

    await authClient.signOut();
    router.push("/login");
    router.refresh();
  };

  return { logout };
}
