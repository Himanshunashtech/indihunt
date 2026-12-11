import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { HomePage } from '@/pages/HomePage'
import { ProductDetailPage } from '@/pages/ProductDetailPage'
import { BestProductsPage } from '@/pages/BestProductsPage'
import { PublicProfilePage } from '@/pages/PublicProfilePage'
import { MakerStreakLeaderboardPage } from '@/pages/MakerStreakLeaderboardPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'best', element: <BestProductsPage /> },
      { path: 'best-products', element: <BestProductsPage /> },
      { path: 'leaderboard', element: <BestProductsPage /> },
      { path: 'top-hunters', element: <MakerStreakLeaderboardPage /> },
      { path: 'hunters', element: <MakerStreakLeaderboardPage /> },
      { path: 'streaks', element: <MakerStreakLeaderboardPage /> },
      { path: 'streak-leaderboard', element: <MakerStreakLeaderboardPage /> },
      { path: 'makers-leaderboard', element: <MakerStreakLeaderboardPage /> },
      { path: 'profile/:username', element: <PublicProfilePage /> },
      { path: 'u/:username', element: <PublicProfilePage /> },
      { path: 'product', element: <ProductDetailPage /> },
      { path: 'product/:id', element: <ProductDetailPage /> },
      { path: '*', element: <HomePage /> },
    ],
  },
])

export const AppRouter = () => {
  return <RouterProvider router={router} />
}
