"use client";
import { t } from "@/shared/i18n";
import { useRouter } from "next/navigation";
import { HeartIcon } from "@phosphor-icons/react";
import { ApiError } from "@/shared/service/apiFetch";
import { useInvitesAccept } from "../invites/hooks/useInvitesAccept";

export function AcceptInvite({ token, name }: { token: string; name: string }) {
  const router = useRouter();
  const accept = useInvitesAccept();
  const error =
    accept.error instanceof ApiError && accept.error.status === 404
      ? t(
          "This invite link is no longer valid: already used, cancelled, or older than 7 days. Ask your partner for a new one.",
        )
      : accept.error
        ? t("Couldn't join. Try again shortly.")
        : null;

  return (
    <div className="fade-in">
      <div
        className="rounded-[28px] p-6 text-white"
        style={{
          background:
            "linear-gradient(150deg,var(--color-forest-soft),var(--color-forest-deep))",
        }}
      >
        <HeartIcon className="h-8 w-8" weight="fill" />
        <h1 className="mt-3 text-2xl font-extrabold">
          {t("You're invited to Haven")}
        </h1>
        <p className="mt-1 text-sm text-white/80">
          {t("Signed in as")} <b className="text-white">{name}</b>.{" "}
          {t(
            "Once you join, you share household money, plans, menus and more.",
          )}
        </p>
      </div>
      {error && (
        <p className="mt-4 rounded-2xl bg-blush p-3 text-sm font-semibold text-terra">
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={accept.isPending || accept.isSuccess}
        onClick={() =>
          accept.mutate(token, { onSuccess: () => router.replace("/") })
        }
        className="tap mt-5 w-full rounded-full bg-forest py-3.5 font-extrabold text-white disabled:opacity-60"
      >
        {accept.isPending || accept.isSuccess ? t("Joining…") : t("Join")}
      </button>
      <button
        type="button"
        onClick={() => router.replace("/")}
        className="tap mt-2 w-full rounded-full py-3 text-sm font-bold text-slate"
      >
        {t("Not now")}
      </button>
    </div>
  );
}
