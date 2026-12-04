'use client'

import { Button } from '@/components/ui/button'
import { Play } from 'lucide-react'

export default function RecapButton({
  year,
  onPlay,
}: {
  year: number
  onPlay: () => void
}) {
  return (
    <Button
      size="lg"
      onClick={onPlay}
      className="relative w-full overflow-hidden bg-linear-to-r from-amber-300 to-orange-400 font-semibold text-black hover:opacity-90 motion-safe:after:absolute motion-safe:after:inset-y-0 motion-safe:after:left-0 motion-safe:after:w-1/4 motion-safe:after:animate-sheen motion-safe:after:bg-white/30"
    >
      <Play className="size-5 fill-current" />
      Play your {year} recap
    </Button>
  )
}
