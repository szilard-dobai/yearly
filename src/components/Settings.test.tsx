import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import { renderWithSettings } from '@/test/test-utils'
import { simulateTranslation } from '@/test/translate'
import userEvent from '@testing-library/user-event'
import { isTrackingOptedOut } from '@/lib/tracking/opt-out'
import Settings from './Settings'

const defaultProps = {
  year: 2024,
  visitCount: 5,
  onReset: vi.fn(),
}

describe('Settings', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Flags', () => {
    it('has no choice of flag style, since every flag is an image', () => {
      renderWithSettings(<Settings {...defaultProps} />)

      expect(screen.queryByText(/flag/i)).not.toBeInTheDocument()
      expect(screen.getAllByRole('switch')).toHaveLength(3)
    })
  })

  describe('Show weekdays', () => {
    it('is off by default', () => {
      localStorage.clear()
      renderWithSettings(<Settings {...defaultProps} />)

      expect(
        screen.getByRole('switch', { name: /show weekdays/i })
      ).not.toBeChecked()
    })

    it('saves the choice', async () => {
      localStorage.clear()
      const user = userEvent.setup()
      renderWithSettings(<Settings {...defaultProps} />)
      const toggle = screen.getByRole('switch', { name: /show weekdays/i })

      await user.click(toggle)

      expect(toggle).toBeChecked()
      expect(
        JSON.parse(localStorage.getItem('countries-in-year-settings') ?? '{}')
      ).toMatchObject({ showWeekdays: true })
    })
  })

  describe('Show notes', () => {
    it('is only offered when signed in, since notes need an account', () => {
      localStorage.clear()
      renderWithSettings(<Settings {...defaultProps} />)

      expect(
        screen.queryByRole('switch', { name: /show notes/i })
      ).not.toBeInTheDocument()
    })

    it('is off by default', () => {
      localStorage.clear()
      renderWithSettings(<Settings {...defaultProps} signedIn />)

      expect(
        screen.getByRole('switch', { name: /show notes/i })
      ).not.toBeChecked()
    })

    it('saves the choice', async () => {
      localStorage.clear()
      const user = userEvent.setup()
      renderWithSettings(<Settings {...defaultProps} signedIn />)
      const toggle = screen.getByRole('switch', { name: /show notes/i })

      await user.click(toggle)

      expect(toggle).toBeChecked()
      expect(
        JSON.parse(localStorage.getItem('countries-in-year-settings') ?? '{}')
      ).toMatchObject({ showNotes: true })
    })
  })

  describe('Share usage stats', () => {
    it('is on by default', () => {
      localStorage.clear()
      renderWithSettings(<Settings {...defaultProps} />)

      expect(
        screen.getByRole('switch', { name: /share usage stats/i })
      ).toBeChecked()
      expect(
        screen.getByText(/never include your trip dates/i)
      ).toBeInTheDocument()
    })

    it('turns usage stats off and on for this browser', async () => {
      localStorage.clear()
      const user = userEvent.setup()
      renderWithSettings(<Settings {...defaultProps} />)
      const toggle = screen.getByRole('switch', { name: /share usage stats/i })

      await user.click(toggle)
      expect(toggle).not.toBeChecked()
      expect(isTrackingOptedOut()).toBe(true)

      await user.click(toggle)
      expect(toggle).toBeChecked()
      expect(isTrackingOptedOut()).toBe(false)
    })
  })

  describe('Week starts on', () => {
    it('should render week starts on dropdown', () => {
      renderWithSettings(<Settings {...defaultProps} />)

      expect(screen.getByText('Week starts on')).toBeInTheDocument()
      expect(screen.getByRole('combobox')).toBeInTheDocument()
    })

    it('should show Monday when weekStartsOn is 1 (default)', () => {
      renderWithSettings(<Settings {...defaultProps} />)

      expect(screen.getByRole('combobox')).toHaveTextContent('Monday')
    })

    it('should allow changing the week start day', async () => {
      const user = userEvent.setup()
      renderWithSettings(<Settings {...defaultProps} />)

      const combobox = screen.getByRole('combobox')
      expect(combobox).toHaveTextContent('Monday')

      await user.click(combobox)

      const sundayOption = await screen.findByRole('option', { name: 'Sunday' })
      await user.click(sundayOption)

      // After selection, the combobox should show Sunday
      expect(combobox).toHaveTextContent('Sunday')
    })

    it('shows the chosen day once after the browser translated the page', async () => {
      localStorage.clear()
      const user = userEvent.setup()
      renderWithSettings(<Settings {...defaultProps} />)

      const combobox = screen.getByRole('combobox')
      for (let i = 0; i < 3; i++) {
        simulateTranslation(combobox)
        await user.click(combobox)
        await screen.findByRole('option', { name: 'Monday' })
        await user.keyboard('{Escape}')
      }

      expect(combobox.textContent?.match(/Monday/g)).toHaveLength(1)
    })

    it('should render all 7 days of the week in dropdown', async () => {
      const user = userEvent.setup()
      renderWithSettings(<Settings {...defaultProps} />)

      const combobox = screen.getByRole('combobox')
      await user.click(combobox)

      const days = [
        'Sunday',
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
      ]

      for (const day of days) {
        expect(
          await screen.findByRole('option', { name: day })
        ).toBeInTheDocument()
      }
    })
  })

  describe('Labels and descriptions', () => {
    it('should have label for week starts on', () => {
      renderWithSettings(<Settings {...defaultProps} />)

      expect(screen.getByText('Week starts on')).toBeInTheDocument()
    })
  })
})
