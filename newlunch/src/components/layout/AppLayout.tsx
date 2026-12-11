import { Outlet } from 'react-router-dom'
import { Toaster } from 'sonner'

export const AppLayout = () => {
  return (
    <div className="min-h-screen bg-[#121212] text-zinc-100">
      <Outlet />

      <Toaster
        theme="dark"
        position="bottom-right"
        richColors
        closeButton
      />
    </div>
  )
}
