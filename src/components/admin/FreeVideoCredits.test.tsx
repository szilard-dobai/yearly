import type { GiftedCredit } from '@/lib/videos/credits'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import FreeVideoCredits from './FreeVideoCredits'

const fetchMock = vi.fn()
const DAY = 86_400_000

function json(body: unknown, status = 200) {
  return Promise.resolve(new Response(JSON.stringify(body), { status }))
}

const WAITING: GiftedCredit = {
  email: 'waiting@example.com',
  expiresAt: new Date(Date.now() + 10 * DAY).toISOString(),
  usedAt: null,
  createdAt: new Date().toISOString(),
}
const USED: GiftedCredit = {
  email: 'used@example.com',
  expiresAt: new Date(Date.now() + 10 * DAY).toISOString(),
  usedAt: new Date().toISOString(),
  createdAt: new Date().toISOString(),
}

describe('FreeVideoCredits', () => {
  let credits: GiftedCredit[]

  beforeEach(() => {
    credits = [WAITING, USED]
    fetchMock.mockReset().mockImplementation((_url, init?: RequestInit) => {
      if (init?.method === 'POST') {
        const body = JSON.parse(String(init.body))
        const credit = {
          ...WAITING,
          email: body.email,
          expiresAt: `${body.lastDay}T23:59:59.000Z`,
        }
        credits = [credit, ...credits]
        return json({ credit }, 201)
      }
      if (init?.method === 'DELETE') {
        credits = credits.filter((credit) => credit !== WAITING)
        return json({ removed: true })
      }
      return json({ credits })
    })
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  function renderPanel(onChange = vi.fn()) {
    render(<FreeVideoCredits onUnauthorized={vi.fn()} onChange={onChange} />)
    return onChange
  }

  it('lists the free videos given, with whether each was used', async () => {
    renderPanel()

    const list = await screen.findByRole('list')
    const [waiting, used] = within(list).getAllByRole('listitem')
    expect(within(waiting).getByText('Waiting')).toBeInTheDocument()
    expect(
      within(waiting).getByRole('button', { name: 'Remove' })
    ).toBeInTheDocument()
    expect(within(used).getByText('Used')).toBeInTheDocument()
    expect(
      within(used).queryByRole('button', { name: 'Remove' })
    ).not.toBeInTheDocument()
  })

  it('gives a free video to an email and says how they claim it', async () => {
    const user = userEvent.setup()
    const onChange = renderPanel()
    await screen.findByRole('list')

    await user.type(
      screen.getByLabelText('Email address'),
      'creator@example.com'
    )
    await user.click(screen.getByRole('button', { name: 'Give a free video' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      'creator@example.com has a free video until'
    )
    expect(screen.getByRole('status')).toHaveTextContent(
      'signing in on yearly.world with this email'
    )
    const post = fetchMock.mock.calls.find(
      ([, init]) => init?.method === 'POST'
    )
    expect(JSON.parse(post?.[1].body)).toMatchObject({
      email: 'creator@example.com',
      lastDay: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    })
    expect(onChange).toHaveBeenCalled()
    expect(screen.getByLabelText('Email address')).toHaveValue('')
  })

  it('shows why a free video was refused', async () => {
    fetchMock.mockImplementation((_url, init?: RequestInit) =>
      init?.method === 'POST'
        ? json(
            {
              error:
                'This email already has a free video waiting, until 31 January 2027',
            },
            409
          )
        : json({ credits })
    )
    const user = userEvent.setup()
    renderPanel()
    await screen.findByRole('list')

    await user.type(screen.getByLabelText('Email address'), 'ana@example.com')
    await user.click(screen.getByRole('button', { name: 'Give a free video' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'already has a free video waiting, until 31 January 2027'
    )
  })

  it('asks before removing an unused free video', async () => {
    const user = userEvent.setup()
    renderPanel()
    const list = await screen.findByRole('list')

    await user.click(within(list).getByRole('button', { name: 'Remove' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Remove' }))

    await waitFor(() =>
      expect(screen.queryByText('waiting@example.com')).not.toBeInTheDocument()
    )
    const remove = fetchMock.mock.calls.find(
      ([, init]) => init?.method === 'DELETE'
    )
    expect(JSON.parse(remove?.[1].body)).toEqual({
      email: 'waiting@example.com',
    })
  })
})
