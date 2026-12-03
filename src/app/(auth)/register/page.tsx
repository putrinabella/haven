"use client";

import { t } from "@/shared/i18n";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  EnvelopeSimpleIcon,
  LockSimpleIcon,
  UserIcon,
} from "@phosphor-icons/react";
import { authClient } from "@/lib/auth/client";
import { RETURN_TO_PARAM, safeReturnTo } from "@/lib/url-state/return-to";
import ActionButton from "@/shared/components/ActionButton";
import FormInput from "@/shared/components/FormInput";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    if (password !== confirmPassword) {
      setErrorMsg(t("The passwords don't match."));
      return;
    }

    setLoading(true);

    const { error } = await authClient.signUp.email({
      name: name.trim(),
      email: email.trim(),
      password,
    });

    setLoading(false);

    if (error) {
      setErrorMsg(error.message ?? t("Couldn't create the account."));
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
        {t("Create a Haven account")}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <FormInput
          label="Full name"
          type="text"
          value={name}
          onChange={(v) => setName(String(v ?? ""))}
          required
          autoComplete="name"
          placeholder="Your name"
          icon={UserIcon}
        />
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
          autoComplete="new-password"
          minLength={8}
          placeholder="At least 8 characters"
          icon={LockSimpleIcon}
        />
        <FormInput
          label="Confirm password"
          type="password"
          value={confirmPassword}
          onChange={(v) => setConfirmPassword(String(v ?? ""))}
          required
          autoComplete="new-password"
          minLength={8}
          placeholder="Repeat the password"
          icon={LockSimpleIcon}
          error={
            confirmPassword && password !== confirmPassword
              ? t("The passwords don't match.")
              : undefined
          }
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
          loadingLabel={t("Creating account…")}
          className="mt-2"
        >
          {t("Register")}
        </ActionButton>
      </form>

      <p className="mt-5 text-center text-sm text-slate">
        {t("Already have an account?")}{" "}
        <Link
          href="/login"
          className="font-bold text-forest underline-offset-2 hover:underline"
        >
          {t("Sign in here")}
        </Link>
      </p>
    </>
  );
}
