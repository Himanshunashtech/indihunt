import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

// High-traffic optimized QueryClient
// Configured with 5 min stale time and deduplication to minimize network overhead at 10M+ MAU scale
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes fresh
      gcTime: 1000 * 60 * 30, // 30 minutes cache retention
      refetchOnWindowFocus: false, // Prevents unnecessary bursts of refetches across millions of browser tabs
      retry: 2,
    },
  },
})

export const QueryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
