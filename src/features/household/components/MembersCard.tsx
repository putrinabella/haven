"use client";
import { t } from "@/shared/i18n";
import { useState } from "react";
import {
  CopyIcon,
  ShareNetworkIcon,
  UserPlusIcon,
  XIcon,
} from "@phosphor-icons/react";
import {
  activeHousehold,
  useHouseholds,
  useMe,
} from "@/shared/hooks/use-session";
import { useToast } from "@/shared/layout/Toast";
import { ApiError } from "@/shared/service/apiFetch";
import { formatDay } from "@/shared/utils/format";
import {
  inviteLink,
  useCreateInvite,
  useInvites,
  useMembers,
  useRevokeInvite,
} from "../api";

const ROLE: Record<string, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
};

/** Members of the active household, and the "invite your partner" flow (link valid 7 days, single use). */
export function MembersCard() {
  const toast = useToast();
  const { data: me } = useMe();
  const { data: households } = useHouseholds();
  const house = activeHousehold(households);
  const canInvite = house?.role === "owner" || house?.role === "admin";
  const { data: members } = useMembers(house?.id);
  const { data: invites } = useInvites(house?.id, canInvite);
  const create = useCreateInvite(house?.id);
  const revoke = useRevokeInvite(house?.id);
  const [link, setLink] = useState<string | null>(null);
  const pending = invites?.filter((i) => i.state === "pending") ?? [];

  async function makeInvite() {
    try {
      const { token } = await create.mutateAsync();
      setLink(inviteLink(token));
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "Couldn't create an invite");
    }
  }

  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      toast("Link copied");
    } catch {
      toast("Copy it by hand: long-press the link");
    }
  }

  async function share() {
    if (!link) return;
    try {
      await navigator.share({
        title: t("Haven invite"),
        text: t("Join the {name} household on Haven:", { name: house?.name }),
        url: link,
      });
    } catch {
      /* closed the share sheet */
    }
  }

  return (
    <div className="hv-card p-4">
      <div className="space-y-3">
        {members?.map((m) => {
          const isMe = m.userId === me?.id;
          const name = isMe
            ? me?.name || me?.email
            : m.displayName || t("Partner");
          return (
            <div key={m.userId} className="flex items-center gap-3">
              <span
                className={`grid h-10 w-10 flex-none place-items-center rounded-full text-sm font-extrabold ${isMe ? "bg-forest text-white" : "bg-sage text-forest"}`}
              >
                {(name || "?").charAt(0).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <b className="block truncate text-sm">
                  {name}
                  {isMe && (
                    <span className="font-semibold text-slate">
                      {" "}
                      ({t("you")})
                    </span>
                  )}
                </b>
                <span className="text-xs text-slate">{t(ROLE[m.role])}</span>
              </span>
            </div>
          );
        })}
      </div>

      {canInvite && (
        <>
          {link ? (
            <div className="mt-4 rounded-2xl bg-sage/30 p-3">
              <p className="text-xs font-bold text-forest">
                {t(
                  "Send this link to your partner (valid 7 days, single use):",
                )}
              </p>
              <p className="mt-1.5 rounded-xl bg-surf px-3 py-2 font-mono text-xs break-all select-all">
                {link}
              </p>
              <div className="mt-2.5 flex gap-2">
                <button
                  type="button"
                  onClick={copy}
                  className="tap flex flex-1 items-center justify-center gap-1.5 rounded-full bg-forest py-2.5 text-sm font-bold text-white"
                >
                  <CopyIcon className="h-4 w-4" /> {t("Copy link")}
                </button>
                {typeof navigator !== "undefined" && "share" in navigator && (
                  <button
                    type="button"
                    onClick={share}
                    className="tap flex flex-1 items-center justify-center gap-1.5 rounded-full bg-surf py-2.5 text-sm font-bold text-forest"
                  >
                    <ShareNetworkIcon className="h-4 w-4" /> {t("Share")}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={makeInvite}
              disabled={create.isPending}
              className="tap mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-sage bg-surf/60 py-3 text-sm font-bold text-forest disabled:opacity-60"
            >
              <UserPlusIcon className="h-4 w-4" />
              {create.isPending
                ? t("Creating link…")
                : t("Invite your partner")}
            </button>
          )}

          {pending.length > 0 && (
            <div className="mt-3 space-y-1.5">
              <p className="text-xs font-bold text-slate">
                {t("Unused invites")}
              </p>
              {pending.map((i) => (
                <div
                  key={i.id}
                  className="flex items-center gap-2 text-xs text-slate"
                >
                  <span className="flex-1">
                    {t("Valid until {date}", {
                      date: formatDay(i.expiresAt.slice(0, 10), true),
                    })}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      revoke.mutate(i.id, {
                        onSuccess: () => toast("Invite cancelled"),
                      })
                    }
                    className="tap flex items-center gap-1 rounded-full border border-line bg-surf px-2.5 py-1 font-bold text-terra"
                  >
                    <XIcon className="h-3 w-3" /> {t("Cancel")}
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
