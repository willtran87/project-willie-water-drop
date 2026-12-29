import { Suspense, act } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

const files = vi.hoisted(() => ({ missing: true }))
vi.mock('../../src/pages/GamePage', () => ({
  // Like a file that can't be fetched, until it can
  get GamePage() {
    if (files.missing) throw new Error('Failed to fetch')
    return () => 'The level'
  },
}))

const open = async () => {
  const { GamePage } = await import('../../src/pages/lazyGame')
  await act(async () => { render(<MemoryRouter><Suspense fallback="Water"><GamePage /></Suspense></MemoryRouter>) })
}

beforeEach(() => {
  vi.resetModules()
  sessionStorage.clear()
  files.missing = true
})
afterEach(() => { vi.restoreAllMocks() })

it('says so when the game does not load without a connection, and tries again when asked', async () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
  await open()
  expect(screen.getByText("The game didn't load. Check your connection.")).toBeInTheDocument()
  await act(async () => { fireEvent.click(screen.getByText('Try again')) })
  expect(screen.getByText('Try again')).toBeInTheDocument()

  files.missing = false
  await act(async () => { fireEvent.click(screen.getByText('Try again')) })
  expect(screen.getByText('The level')).toBeInTheDocument()
})

it('fetches the page again once, in case there is a new version', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {}) // jsdom can't reload
  await open()
  expect(screen.getByText('Water')).toBeInTheDocument()
  expect(sessionStorage).toHaveLength(1)
  document.body.innerHTML = ''

  vi.resetModules()
  await open()
  expect(screen.getByText("The game didn't load. Check your connection.")).toBeInTheDocument()
})

it('leaves the menus alone when the game does not arrive in the background', async () => {
  const { fetchGameSoon } = await import('../../src/pages/lazyGame')
  fetchGameSoon()
  await new Promise(resolve => setTimeout(resolve, 100))
  expect(sessionStorage).toHaveLength(0)
})
