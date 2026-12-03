"use client";

import { t } from "@/shared/i18n";
import { btn } from "@/shared/ui/kit";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth/client";
import { RETURN_TO_PARAM, safeReturnTo } from "@/lib/url-state/return-to";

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
        <div>
          <label
            htmlFor="name"
            className="mb-1.5 block text-xs font-bold text-slate"
          >
            {t("Full name")}
          </label>
          <input
            id="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("Your name")}
            className="w-full rounded-full border border-line bg-surf px-4 py-2.5 text-sm text-ink outline-none focus:border-forest focus:ring-2 focus:ring-forest/20"
          />
        </div>

        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block text-xs font-bold text-slate"
          >
            {t("Email")}
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@email.com"
            className="w-full rounded-full border border-line bg-surf px-4 py-2.5 text-sm text-ink outline-none focus:border-forest focus:ring-2 focus:ring-forest/20"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-1.5 block text-xs font-bold text-slate"
          >
            {t("Password")}
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t("At least 8 characters")}
            className="w-full rounded-full border border-line bg-surf px-4 py-2.5 text-sm text-ink outline-none focus:border-forest focus:ring-2 focus:ring-forest/20"
          />
        </div>

        <div>
          <label
            htmlFor="confirmPassword"
            className="mb-1.5 block text-xs font-bold text-slate"
          >
            {t("Confirm password")}
          </label>
          <input
            id="confirmPassword"
            type="password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder={t("Repeat the password")}
            className="w-full rounded-full border border-line bg-surf px-4 py-2.5 text-sm text-ink outline-none focus:border-forest focus:ring-2 focus:ring-forest/20"
          />
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="rounded-2xl bg-blush px-3 py-2 text-sm font-semibold text-terra"
          >
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className={`${btn.primary} mt-2 w-full py-3`}
        >
          {loading ? t("Creating account…") : t("Register")}
        </button>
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
