import { Suspense } from "react";
import { connection } from "next/server";
import { Onboarding } from "@/features/household/components/Onboarding";
import { requirePageUser } from "@/server/auth";
import { AppShell } from "@/shared/layout/AppShell";
import { ShellSkeleton } from "@/shared/layout/HouseholdGate";

// Authorization happens on the server for every request.
// Wait for an incoming request before accessing Neon Auth cookies.
async function AuthGate({ children }: { children: React.ReactNode }) {
  await connection();
  await requirePageUser();

  return <AppShell onboarding={<Onboarding />}>{children}</AppShell>;
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1120px] px-5 pt-20">
          <ShellSkeleton />
        </div>
      }
    >
      <AuthGate>{children}</AuthGate>
    </Suspense>
  );
}
