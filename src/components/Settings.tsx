'use client'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { DAYS_OF_WEEK } from '@/lib/constants'
import { useSettings, type WeekStartsOn } from '@/lib/contexts/SettingsContext'
import { trackEvent } from '@/lib/tracking'
import {
  setTrackingOptedOut,
  useTrackingOptedOut,
} from '@/lib/tracking/opt-out'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'

interface SettingsProps {
  year: number
  visitCount: number
  onReset: () => void
  signedIn?: boolean
}

export default function Settings({
  year,
  visitCount,
  onReset,
  signedIn = false,
}: SettingsProps) {
  const { settings, actions } = useSettings()
  const usageStatsOff = useTrackingOptedOut()
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false)

  const handleReset = () => {
    trackEvent('calendar_reset', { year, visitCount })
    onReset()
    setIsResetDialogOpen(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="week-starts-on">Week starts on</Label>
        <Select
          value={settings.weekStartsOn.toString()}
          onValueChange={(value) =>
            actions.setWeekStartsOn(Number(value) as WeekStartsOn)
          }
        >
          <SelectTrigger id="week-starts-on">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DAYS_OF_WEEK.map((day) => (
              <SelectItem key={day.value} value={day.value.toString()}>
                {day.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="space-y-0.5">
          <Label htmlFor="highlight-today">Highlight today</Label>
          <p className="text-sm text-muted-foreground">
            Show today&apos;s date in red on the calendar
          </p>
        </div>
        <Switch
          id="highlight-today"
          checked={settings.highlightToday}
          onCheckedChange={actions.setHighlightToday}
        />
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="space-y-0.5">
          <Label htmlFor="show-weekdays">Show weekdays</Label>
          <p className="text-sm text-muted-foreground">
            Show M, T, W… above each month on the calendar
          </p>
        </div>
        <Switch
          id="show-weekdays"
          checked={settings.showWeekdays}
          onCheckedChange={(showWeekdays) =>
            actions.updateSettings({ showWeekdays })
          }
        />
      </div>

      {signedIn && (
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <Label htmlFor="show-notes">Show notes</Label>
            <p className="text-sm text-muted-foreground">
              List each month&apos;s notes under it on the calendar
            </p>
          </div>
          <Switch
            id="show-notes"
            checked={settings.showNotes}
            onCheckedChange={(showNotes) =>
              actions.updateSettings({ showNotes })
            }
          />
        </div>
      )}

      <div className="flex items-center justify-between gap-4">
        <div className="space-y-0.5">
          <Label htmlFor="usage-stats">Share usage stats</Label>
          <p className="text-sm text-muted-foreground">
            Helps us see which features people use. Stats use a random ID and
            never include your trip dates.
          </p>
        </div>
        <Switch
          id="usage-stats"
          checked={!usageStatsOff}
          onCheckedChange={(checked) => setTrackingOptedOut(!checked)}
        />
      </div>

      <div className="pt-4 border-t border-gray-200 dark:border-white/8">
        <AlertDialog
          open={isResetDialogOpen}
          onOpenChange={setIsResetDialogOpen}
        >
          <AlertDialogTrigger asChild>
            <Button
              variant="destructive"
              className="w-full"
              disabled={visitCount === 0}
            >
              <Trash2 className="size-4" />
              Reset Calendar for {year}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent
            onOverlayClick={() => setIsResetDialogOpen(false)}
          >
            <AlertDialogHeader>
              <AlertDialogTitle>Reset calendar for {year}?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete all {visitCount} visit
                {visitCount !== 1 ? 's' : ''} from your {year} calendar. This
                action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleReset}
                className="bg-destructive text-white hover:bg-destructive/90"
              >
                Reset Calendar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  )
}
