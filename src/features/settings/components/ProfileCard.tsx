"use client";
import { t } from "@/shared/i18n";
import { useState } from "react";
import { PencilSimpleIcon } from "@phosphor-icons/react";
import { useMe } from "@/shared/hooks/use-session";
import { FormSheet, type Field } from "@/shared/ui/form";
import { useProfileAll } from "../profile/hooks/useProfileAll";
import { useProfileForm } from "../profile/hooks/useProfileForm";

const fields: Field[] = [
  {
    name: "displayName",
    label: "Nickname",
    required: true,
    placeholder: "Na",
  },
  {
    name: "avatarUrl",
    label: "Profile photo",
    type: "photo",
    upload: "avatars",
  },
];

/** Your name and photo as the household sees them (members, activity, chores). */
export function ProfileCard() {
  const { data: me } = useMe();
  const profile = useProfileAll();
  const save = useProfileForm();
  const [open, setOpen] = useState(false);
  const p = profile.data;
  const name = p?.displayName || me?.name || t("No name");

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hv-card tap flex w-full items-center gap-3 p-4 text-left"
      >
        {p?.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- uploaded photo or an https URL on any host
          <img
            src={p.avatarUrl}
            alt=""
            className="h-12 w-12 flex-none rounded-full object-cover"
          />
        ) : (
          <span className="grid h-12 w-12 flex-none place-items-center rounded-full bg-forest text-base font-extrabold text-white">
            {name.charAt(0).toUpperCase()}
          </span>
        )}
        <span className="min-w-0 flex-1">
          <b className="block truncate text-sm">{name}</b>
          <span className="block truncate text-xs text-slate">{me?.email}</span>
        </span>
        <PencilSimpleIcon className="h-5 w-5 flex-none text-slate" />
      </button>
      <FormSheet
        open={open}
        onClose={() => setOpen(false)}
        title="Profile"
        fields={fields}
        initial={{
          displayName: p?.displayName ?? me?.name ?? "",
          avatarUrl: p?.avatarUrl ?? "",
        }}
        onSubmit={(v) =>
          save({
            displayName: (v.displayName as string | null) || null,
            avatarUrl: (v.avatarUrl as string | null) || null,
          })
        }
      />
    </>
  );
}
