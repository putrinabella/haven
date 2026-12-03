"use client";
import { HouseIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import ActionButton from "@/shared/components/ActionButton";
import { IndicatorEmpty } from "@/shared/components/IndicatorEmptyData";
import { t } from "@/shared/i18n";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-sm flex-col justify-center p-6">
      <IndicatorEmpty
        icon={MagnifyingGlassIcon}
        title="Page not found"
        description="This page doesn't exist or was moved."
      />
      <ActionButton to="/" icon={HouseIcon} className="mx-auto mt-4">
        {t("Back to Home")}
      </ActionButton>
    </main>
  );
}
