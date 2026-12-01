'use client'

import { EXAMPLE_VIDEOS } from '@/lib/example-videos'
import type { HomepageExample } from '@/lib/homepage-examples'
import { useNearViewport } from '@/lib/hooks/useNearViewport'
import { useResolvedColorScheme } from '@/lib/hooks/useResolvedColorScheme'
import { cn } from '@/lib/utils'
import type { VideoKind } from '@/lib/video'
import { useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'

export function ExampleVideo({
  kind,
  poster,
  label,
  className,
}: {
  kind: VideoKind
  poster: HomepageExample
  label: string
  className?: string
}) {
  const colorScheme = useResolvedColorScheme()
  const reducedMotion = useReducedMotion() ?? false
  const { ref, isNear } = useNearViewport<HTMLElement>()
  const videoRef = useRef<HTMLVideoElement>(null)
  const theme = colorScheme ?? 'light'
  const video = EXAMPLE_VIDEOS[kind]
  const playing = isNear && colorScheme !== null && !reducedMotion

  useEffect(() => {
    if (playing) videoRef.current?.play().catch(() => {})
  }, [playing, theme])

  return (
    <figure
      ref={ref}
      aria-label={label}
      className={cn(
        'relative aspect-9/16 w-full overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-lg dark:border-white/8 dark:bg-black dark:shadow-[0_0_40px_rgba(255,255,255,0.06)]',
        className
      )}
    >
      <video
        key={theme}
        ref={videoRef}
        src={video[theme]}
        poster={colorScheme ? poster[colorScheme].src : undefined}
        width={video.width}
        height={video.height}
        preload={playing ? 'auto' : 'none'}
        controls={reducedMotion}
        muted
        loop
        playsInline
        className="size-full object-cover"
      />
    </figure>
  )
}
