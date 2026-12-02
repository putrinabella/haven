"use client";
import { t } from "@/shared/i18n";
import { CameraIcon, CircleNotchIcon, XIcon } from "@phosphor-icons/react";
import { useRef, useState } from "react";
import { ApiError } from "@/shared/service/apiFetch";
import { uploadPhoto, type UploadKind } from "@/shared/utils/photo";

/**
 * Photo picker: on a phone the button offers the camera or the gallery. The photo is shrunk and uploaded
 * at once; the field's value is its URL. `round` shows an avatar-style circle.
 */
export function PhotoInput({
  value,
  onChange,
  kind,
  round,
  label = "Take or choose a photo",
  onBusy,
}: {
  value: string;
  onChange: (url: string) => void;
  kind: UploadKind;
  round?: boolean;
  label?: string;
  onBusy?: (busy: boolean) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    onBusy?.(true);
    setError(null);
    try {
      onChange(await uploadPhoto(file, kind));
    } catch (e) {
      setError(
        e instanceof ApiError && e.code === "uploads_disabled"
          ? t("Photo upload isn't enabled on the server yet.")
          : e instanceof ApiError && e.status === 422
            ? t("Only JPEG, PNG or WebP photos.")
            : t("Upload failed. Try again."),
      );
    } finally {
      setBusy(false);
      onBusy?.(false);
      if (ref.current) ref.current.value = "";
    }
  };

  const shape = round ? "h-20 w-20 rounded-full" : "h-24 w-32 rounded-2xl";
  return (
    <span className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => ref.current?.click()}
        disabled={busy}
        aria-label={t(label)}
        className={`tap relative grid flex-none place-items-center overflow-hidden border border-dashed border-line bg-surf text-slate ${shape}`}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element -- user photos from blob storage, any size
          <img src={value} alt="" className="h-full w-full object-cover" />
        ) : (
          <CameraIcon className="h-6 w-6" />
        )}
        {busy && (
          <span className="absolute inset-0 grid place-items-center bg-ink/40 text-white">
            <CircleNotchIcon className="h-6 w-6 animate-spin" />
          </span>
        )}
      </button>
      <span className="min-w-0 flex-1 space-y-1">
        <button
          type="button"
          onClick={() => ref.current?.click()}
          disabled={busy}
          className="block text-sm font-bold text-forest"
        >
          {busy ? t("Uploading…") : value ? t("Change photo") : t(label)}
        </button>
        {value && !busy && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="flex items-center gap-1 text-xs font-semibold text-terra"
          >
            <XIcon className="h-3 w-3" /> {t("Remove photo")}
          </button>
        )}
        {error && <span className="block text-xs text-terra">{error}</span>}
      </span>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => pick(e.target.files?.[0])}
      />
    </span>
  );
}
