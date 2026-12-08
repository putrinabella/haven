"use client";
import { t } from "@/shared/i18n";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { HouseIcon, LinkIcon } from "@phosphor-icons/react";
import { ApiError } from "@/shared/service/apiFetch";
import { useHouseholdsForm } from "../households/hooks/useHouseholdsForm";
import { useInvitesAccept } from "../invites/hooks/useInvitesAccept";
import { tokenFromInput } from "../utils/invite";
import ActionButton from "@/shared/components/ActionButton";
import FormInput from "@/shared/components/FormInput";

/** First run: create a household, or join your partner's with their invite link. */
export function Onboarding() {
  return (
    <div className="fade-in mx-auto mt-6 max-w-md">
      <CreateHousehold />
      <JoinWithLink />
    </div>
  );
}

function CreateHousehold() {
  const create = useHouseholdsForm();
  const [name, setName] = useState(() => t("Our Home"));
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await create.mutateAsync(name);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : t("Couldn't create the household. Try again."),
      );
    }
  }

  return (
    <form onSubmit={submit}>
      <div
        className="rounded-[28px] p-6 text-white"
        style={{
          background:
            "linear-gradient(150deg,var(--color-forest-soft),var(--color-forest-deep))",
        }}
      >
        <HouseIcon className="h-8 w-8" />
        <h2 className="mt-3 text-2xl font-extrabold">
          {t("Welcome to Haven")}
        </h2>
        <p className="mt-1 text-sm text-white/80">
          {t(
            "Create a household first. You can invite your partner later from Settings.",
          )}
        </p>
      </div>
      <FormInput
        id="household-name"
        label="Household name"
        required
        maxLength={80}
        value={name}
        onChange={(v) => setName(String(v ?? ""))}
        error={error ?? undefined}
        className="mt-5"
      />
      <ActionButton
        type="submit"
        block
        size="lg"
        loading={create.isPending}
        loadingLabel={t("Setting up…")}
        className="mt-4"
      >
        {t("Start")}
      </ActionButton>
      <p className="mt-3 text-center text-xs text-slate">
        {t(
          "Money categories, a cash account and starter budget pockets are created for you.",
        )}
      </p>
    </form>
  );
}

function JoinWithLink() {
  const router = useRouter();
  const accept = useInvitesAccept();
  const [value, setValue] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        accept.mutate(tokenFromInput(value), {
          onSuccess: () => router.refresh(),
        });
      }}
      className="hv-card mt-6 p-4"
    >
      <b className="flex items-center gap-2 text-sm">
        <LinkIcon className="h-4 w-4 text-forest" />{" "}
        {t("Got an invite link from your partner?")}
      </b>
      <p className="mt-1 text-xs text-slate">
        {t("Open the link directly, or paste it here.")}
      </p>
      <div className="mt-3 flex gap-2">
        <FormInput
          id="invite-link"
          label="Invite link"
          hideLabel
          required
          value={value}
          onChange={(v) => setValue(String(v ?? ""))}
          placeholder="https://…/invite/…"
          className="min-w-0 flex-1"
        />
        <ActionButton type="submit" loading={accept.isPending}>
          {t("Join")}
        </ActionButton>
      </div>
      {accept.isError && (
        <p className="mt-2 text-xs font-semibold text-terra">
          {accept.error instanceof ApiError && accept.error.status === 404
            ? t(
                "The link is not valid (used, cancelled, or older than 7 days).",
              )
            : t("Couldn't join. Try again.")}
        </p>
      )}
    </form>
  );
}
