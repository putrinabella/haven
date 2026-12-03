"use client";

import { t } from "@/shared/i18n";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { EnvelopeSimpleIcon, LockSimpleIcon } from "@phosphor-icons/react";
import { authClient } from "@/lib/auth/client";
import { RETURN_TO_PARAM, safeReturnTo } from "@/lib/url-state/return-to";
import ActionButton from "@/shared/components/ActionButton";
import FormInput from "@/shared/components/FormInput";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    const { error } = await authClient.signIn.email({
      email,
      password,
    });

    setLoading(false);

    if (error) {
      setErrorMsg(error.message ?? t("Wrong email or password."));
      return;
    }

    router.push(
      safeReturnTo(
        new URLSearchParams(window.location.search).get(RETURN_TO_PARAM),
        "/",
      ),
    );
    router.refresh();
  }

  return (
    <>
      <h1 className="mb-5 text-lg font-extrabold text-ink">
        {t("Sign in to Haven")}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <FormInput
          label="Email"
          type="email"
          value={email}
          onChange={(v) => setEmail(String(v ?? ""))}
          required
          autoComplete="email"
          placeholder="name@email.com"
          icon={EnvelopeSimpleIcon}
        />
        <FormInput
          label="Password"
          type="password"
          value={password}
          onChange={(v) => setPassword(String(v ?? ""))}
          required
          autoComplete="current-password"
          icon={LockSimpleIcon}
        />

        {errorMsg && (
          <p
            role="alert"
            className="rounded-2xl bg-blush px-3 py-2 text-sm font-semibold text-terra"
          >
            {errorMsg}
          </p>
        )}

        <ActionButton
          type="submit"
          block
          size="lg"
          loading={loading}
          loadingLabel={t("Processing…")}
          className="mt-2"
        >
          {t("Sign in")}
        </ActionButton>
      </form>

      <p className="mt-5 text-center text-sm text-slate">
        {t("No account yet?")}{" "}
        <Link
          href="/register"
          className="font-bold text-forest underline-offset-2 hover:underline"
        >
          {t("Register here")}
        </Link>
      </p>
    </>
  );
}
