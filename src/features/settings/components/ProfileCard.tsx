"use client";
import { useState } from "react";
import { PencilSimpleIcon } from "@phosphor-icons/react";
import { useMe } from "@/shared/hooks/use-session";
import { FormSheet, type Field } from "@/shared/ui/form";
import { useMeCrud, useProfile } from "../api";

const fields: Field[] = [
  {
    name: "displayName",
    label: "Nama panggilan",
    required: true,
    placeholder: "Na",
  },
  { name: "avatarUrl", label: "Link foto profil (https, opsional)" },
];

/** Your name and photo as the household sees them (members, activity, chores). */
export function ProfileCard() {
  const { data: me } = useMe();
  const profile = useProfile();
  const crud = useMeCrud();
  const [open, setOpen] = useState(false);
  const p = profile.data;
  const name = p?.displayName || me?.name || "Tanpa nama";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hv-card tap flex w-full items-center gap-3 p-4 text-left"
      >
        {p?.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- user-supplied https URL on any host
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
        title="Profil"
        fields={fields}
        initial={{
          displayName: p?.displayName ?? me?.name ?? "",
          avatarUrl: p?.avatarUrl ?? "",
        }}
        onSubmit={(v) =>
          crud.action("PATCH", "/profile", {
            displayName: v.displayName,
            avatarUrl: (v.avatarUrl as string)?.trim() || null,
          })
        }
      />
    </>
  );
}
