import { Link } from 'react-router-dom'
import { Zap } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

export const Navbar = () => {
  return (
    <header className="sticky top-0 z-50 backdrop-blur-md bg-[#0b0f19]/80 border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-cyan-400 p-0.5 shadow-md shadow-indigo-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Zap className="w-4 h-4 text-indigo-400" />
              </div>
            </div>
            <span className="font-bold text-base text-white">App</span>
          </Link>

          <div className="flex items-center gap-2">
            <Badge variant="cyan" className="text-xs">
              ⚡ Lightning Fast
            </Badge>
          </div>
        </div>
      </div>
    </header>
  )
}
