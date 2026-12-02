import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { AcceptInvite } from "@/features/household/components/AcceptInvite";
import { getUser } from "@/server/auth";

export const metadata: Metadata = { title: "Undangan" };

/** Invite link: /invite/<token>. Signed-out visitors log in first and come back here. */
async function InviteGate({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const user = await getUser();
  if (!user)
    redirect(`/login?returnTo=${encodeURIComponent(`/invite/${token}`)}`);
  return <AcceptInvite token={token} name={user.name || user.email} />;
}

export default function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-[28px] bg-sage/40" />
        }
      >
        <InviteGate params={params} />
      </Suspense>
    </main>
  );
}
