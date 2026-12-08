"use client";

import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { shouldSuppressStoreAuthFeedback } from "@/lib/api/errors";
import { GC_TIME_MS } from "@/lib/react-query/policy";
import { registerQueryClient } from "@/lib/react-query/query-client-ref";
import { showError } from "@/lib/toast";

export default function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        queryCache: new QueryCache({
          onError: (error, query) => {
            if (!query.meta?.toastOnError) return;
            if (shouldSuppressStoreAuthFeedback(error)) return;
            showError(error, "Failed to load data");
          },
        }),
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: false,
            retry: 1,
            gcTime: GC_TIME_MS,
          },
          mutations: {
            onError: (error, _variables, _context, mutation) => {
              if (mutation.meta?.silentError) return;
              if (shouldSuppressStoreAuthFeedback(error)) return;
              showError(error);
            },
          },
        },
      })
  );

  useEffect(() => {
    registerQueryClient(client);
  }, [client]);

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
