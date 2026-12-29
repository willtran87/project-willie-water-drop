import { act } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'

const NOTE = 'willie-water-drop-updated'
const OLD = '/assets/index-old.js'
const NEW = '/assets/index-new.js'
const pageWith = (script: string) => `<!doctype html><html><head><script type="module" crossorigin src="${script}"></script></head><body></body></html>`

let latest: () => Promise<Response>
let go: (to: string) => Promise<void>

function Screen() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  go = to => act(async () => { await navigate(to) })
  return <p>{pathname}</p>
}

/** Loads the game, as if in a new page. */
async function open(path = '/') {
  vi.resetModules()
  const { Guard, useGuard } = await import('../src/pages/Guard')
  function Skip() {
    const { hasChosen, letIn } = useGuard()
    return hasChosen ? null : <button onClick={letIn}>Skip</button>
  }
  await act(async () => { render(<MemoryRouter initialEntries={[path]}><Guard><Screen /><Skip /></Guard></MemoryRouter>) })
}

// jsdom can't load a page again, but the note that is left for the next one says that it was asked to
const update = () => sessionStorage.getItem(NOTE)

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubEnv('PROD', true)
  latest = async () => new Response(pageWith(OLD))
  vi.stubGlobal('fetch', vi.fn(() => latest()))
  document.head.innerHTML = `<script type="module" src="${OLD}"></script>`
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  sessionStorage.clear()
  localStorage.clear()
  document.head.innerHTML = ''
})

async function openAndSkip() {
  await open()
  fireEvent.click(screen.getByText('Skip'))
}

it('loads a new version on the way back to the title screen, and not in the middle of a level', async () => {
  await openAndSkip()
  await go('/')
  expect(update()).toBeNull()

  await go('/game/11')
  latest = async () => new Response(pageWith(NEW))
  document.dispatchEvent(new Event('visibilitychange'))
  await act(async () => {})
  await go('/levels')
  expect(update()).toBeNull()

  await go('/')
  expect(update()).toBe(NEW)
})

it('goes straight back to the title screen afterwards, once', async () => {
  sessionStorage.setItem(NOTE, NEW)
  await open()
  expect(screen.getByText('/')).toBeInTheDocument()
  expect(update()).toBeNull()
  cleanup()

  await open()
  expect(screen.getByText('/opening')).toBeInTheDocument()
})

it('does not go on trying when loading again brings back the old version', async () => {
  sessionStorage.setItem(NOTE, NEW)
  latest = async () => new Response(pageWith(NEW))
  await open()
  await go('/facts')
  await go('/')
  expect(update()).toBeNull()
})

it('looks again when somebody comes back to a title screen that was left open', async () => {
  await openAndSkip()
  await go('/')
  latest = async () => new Response(pageWith(NEW))
  await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
  expect(update()).toBe(NEW)
})

it('waits until the next time when the player has already pressed something', async () => {
  await openAndSkip()
  await go('/facts')
  let answer = (_: Response) => {}
  latest = () => new Promise(resolve => { answer = resolve })
  await go('/')
  fireEvent.pointerDown(document.body)
  await act(async () => { answer(new Response(pageWith(NEW))) })
  expect(update()).toBeNull()

  await go('/facts')
  await go('/')
  expect(update()).toBe(NEW)
})

it.each([
  ['there is no connection', async () => { throw new TypeError('Failed to fetch') }],
  ['the network answers with a page of its own', async () => new Response(pageWith('https://hotel.example/sign-in.js'))],
  ['the page is missing', async () => new Response(pageWith(NEW), { status: 404 })],
  ['there is nothing new', async () => new Response(pageWith(OLD))],
])('leaves things alone when %s', async (_why, answer) => {
  latest = answer
  await openAndSkip()
  await go('/facts')
  await go('/')
  expect(fetch).toHaveBeenCalled()
  expect(update()).toBeNull()
})

it('does not close a sign that is being read', async () => {
  await openAndSkip()
  await go('/')
  latest = async () => new Response(pageWith(NEW))
  const sign = document.body.appendChild(document.createElement('div'))
  sign.setAttribute('role', 'dialog')
  await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
  expect(update()).toBeNull()
  sign.remove()
  await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
  expect(update()).toBe(NEW)
})

it('does not end full screen', async () => {
  latest = async () => new Response(pageWith(NEW))
  await openAndSkip()
  await go('/facts')
  Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: document.body })
  await go('/')
  expect(update()).toBeNull()
  Reflect.deleteProperty(document, 'fullscreenElement')
})

it('does not lose progress that the browser would not keep', async () => {
  latest = async () => new Response(pageWith(NEW))
  await openAndSkip()
  await go('/facts')
  const { save } = await import('../src/storage')
  const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Full') })
  save('willie-water-drop', '{}')
  setItem.mockRestore()
  await go('/')
  expect(update()).toBeNull()
})
