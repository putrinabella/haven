"use client";

import { t } from "@/shared/i18n";
import { btn } from "@/shared/ui/kit";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth/client";
import { RETURN_TO_PARAM, safeReturnTo } from "@/lib/url-state/return-to";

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
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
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
          {loading ? t("Processing…") : t("Sign in")}
        </button>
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
