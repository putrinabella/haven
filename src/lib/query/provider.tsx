// provider.tsx
"use client";
import {
  QueryClient,
  QueryClientProvider,
  isServer,
  onlineManager,
} from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { makePersister, OFFLINE_BUSTER, OFFLINE_MAX_AGE } from "./offline";

// 4xx answers (no household, not found, validation, forbidden) do not change on retry: fail fast.
// Network errors and 5xx get two more tries.
const retry = (failures: number, error: unknown) => {
  // Duck-typed (lib/ must not import shared/): ApiError carries the HTTP status.
  const status = (error as { status?: unknown } | null)?.status;
  return !(typeof status === "number" && status < 500) && failures < 2;
};

const make = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        // Kept at least as long as the offline copy, or it would be dropped before being saved.
        gcTime: OFFLINE_MAX_AGE,
        // Coming back to the app (switching apps, unlocking the phone) refreshes anything older than staleTime,
        // so a partner's changes show up. Installed PWAs have no pull-to-refresh.
        refetchOnWindowFocus: true,
        retry,
      },
      mutations: {
        // Run (and fail fast with "you're offline") instead of silently waiting for the network:
        // offline the app is read-only, so a form never hangs on "Saving…".
        networkMode: "always",
      },
    },
  });
let browserClient: QueryClient | undefined;

// TanStack assumes "online" until an online/offline event fires; an app opened without signal
// would then retry (and look broken) instead of showing the saved copy and the offline banner.
if (!isServer && typeof navigator !== "undefined")
  onlineManager.setOnline(navigator.onLine);
let persister: ReturnType<typeof makePersister> | undefined;

export function QueryProvider({ children }: { children: React.ReactNode }) {
  if (isServer)
    return (
      <QueryClientProvider client={make()}>{children}</QueryClientProvider>
    );
  const client = (browserClient ??= make());
  persister ??= makePersister();
  return (
    <PersistQueryClientProvider
      client={client}
      persistOptions={{
        persister,
        maxAge: OFFLINE_MAX_AGE,
        buster: OFFLINE_BUSTER,
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}

/** For sign-out: drop everything in memory too, so nothing of the old session lingers. */
export const clearQueryCache = () => browserClient?.clear();
