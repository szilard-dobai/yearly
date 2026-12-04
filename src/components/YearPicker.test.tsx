import { calendarYears } from '@/lib/calendar'
import { simulateTranslation } from '@/test/translate'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import YearPicker from './YearPicker'

const NO_TRIPS = new Set<number>()
const LAST_YEAR = new Date().getFullYear() + 3

function renderPicker(year: number, yearsWithTrips = NO_TRIPS) {
  const onChange = vi.fn()
  render(
    <YearPicker
      year={year}
      yearsWithTrips={yearsWithTrips}
      onChange={onChange}
    />
  )
  return { onChange, user: userEvent.setup() }
}

function StatefulPicker() {
  const [year, setYear] = useState(2014)
  return <YearPicker year={year} yearsWithTrips={NO_TRIPS} onChange={setYear} />
}

describe('YearPicker', () => {
  it('steps one year back or forward with the arrows', async () => {
    const { onChange, user } = renderPicker(2014)

    expect(
      screen.getByRole('button', { name: 'Year 2014' })
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Previous year' }))
    expect(onChange).toHaveBeenLastCalledWith(2013, 'arrow')

    await user.click(screen.getByRole('button', { name: 'Next year' }))
    expect(onChange).toHaveBeenLastCalledWith(2015, 'arrow')
  })

  it('stops at 2000 and three years ahead', () => {
    renderPicker(2000)
    expect(screen.getByRole('button', { name: 'Previous year' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next year' })).toBeEnabled()
  })

  it('stops three years ahead', () => {
    renderPicker(LAST_YEAR)
    expect(screen.getByRole('button', { name: 'Next year' })).toBeDisabled()
  })

  it('opens a grid of every year from 2000, with the chosen one focused', async () => {
    const { user } = renderPicker(2014)

    await user.click(screen.getByRole('button', { name: 'Year 2014' }))
    const dialog = await screen.findByRole('dialog', { name: 'Choose a year' })

    const years = calendarYears()
    expect(years[0]).toBe(2000)
    expect(years.at(-1)).toBe(LAST_YEAR)
    for (const year of years) {
      expect(
        screen.getByRole('button', { name: String(year) })
      ).toBeInTheDocument()
    }
    const chosen = screen.getByRole('button', { name: '2014' })
    expect(chosen).toHaveAttribute('aria-pressed', 'true')
    expect(chosen).toHaveFocus()
    expect(dialog).toBeInTheDocument()
  })

  it('marks the years that have trips', async () => {
    const { user } = renderPicker(2026, new Set([2011, 2019]))

    await user.click(screen.getByRole('button', { name: 'Year 2026' }))

    expect(
      await screen.findByRole('button', { name: '2011, has trips' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '2019, has trips' })
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '2012' })).toBeInTheDocument()
  })

  it('picks a year from the grid and closes it', async () => {
    const { onChange, user } = renderPicker(2026)

    await user.click(screen.getByRole('button', { name: 'Year 2026' }))
    await user.click(await screen.findByRole('button', { name: '2011' }))

    expect(onChange).toHaveBeenCalledWith(2011, 'grid')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('closes without a change when the chosen year is picked again', async () => {
    const { onChange, user } = renderPicker(2026)

    await user.click(screen.getByRole('button', { name: 'Year 2026' }))
    await user.click(await screen.findByRole('button', { name: '2026' }))

    expect(onChange).not.toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('moves through the grid with the keyboard', async () => {
    const { onChange, user } = renderPicker(2014)

    await user.click(screen.getByRole('button', { name: 'Year 2014' }))
    await screen.findByRole('dialog')

    await user.keyboard('{ArrowUp}')
    expect(screen.getByRole('button', { name: '2009' })).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('button', { name: '2010' })).toHaveFocus()
    await user.keyboard('{Home}')
    expect(screen.getByRole('button', { name: '2000' })).toHaveFocus()
    await user.keyboard('{ArrowLeft}')
    expect(screen.getByRole('button', { name: '2000' })).toHaveFocus()
    await user.keyboard('{End}')
    expect(
      screen.getByRole('button', { name: String(LAST_YEAR) })
    ).toHaveFocus()
    await user.keyboard('{Home}{ArrowDown}{Enter}')

    expect(onChange).toHaveBeenCalledWith(2005, 'grid')
  })

  it('keeps showing one year when the browser translates the page', async () => {
    render(<StatefulPicker />)
    const user = userEvent.setup()
    const group = screen.getByRole('group', { name: 'Year' })

    simulateTranslation(group)
    await user.click(screen.getByRole('button', { name: 'Next year' }))
    await user.click(screen.getByRole('button', { name: 'Next year' }))

    expect(group.textContent?.match(/\d{4}/g)).toEqual(['2016'])
  })
})
