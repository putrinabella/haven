// provider.tsx
"use client";
import {
  QueryClient,
  QueryClientProvider,
  isServer,
} from "@tanstack/react-query";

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
        gcTime: 10 * 60_000,
        refetchOnWindowFocus: false,
        retry,
      },
    },
  });
let browserClient: QueryClient | undefined;

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const client = isServer ? make() : (browserClient ??= make());
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
