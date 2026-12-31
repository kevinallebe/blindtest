import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as spotifyService from '../../services/spotify.js'
import AdminTab from './AdminTab.jsx'

function buildBranding(overrides = {}) {
  return {
    name: 'Blindtest',
    initials: 'BT',
    setName: vi.fn(),
    setInitials: vi.fn(),
    ...overrides,
  }
}

function buildSpotify(overrides = {}) {
  return {
    status: 'ready',
    error: null,
    reconnect: vi.fn(),
    ...overrides,
  }
}

beforeEach(() => {
  localStorage.clear()
})

describe('AdminTab — Spotify reconnection (Epic 12)', () => {
  it('does not render the section when no spotify prop is provided', () => {
    render(<AdminTab branding={buildBranding()} />)
    expect(screen.queryByText('Connexion Spotify')).not.toBeInTheDocument()
  })

  it('wires the reconnect button to spotify.reconnect', () => {
    const spotify = buildSpotify()
    render(<AdminTab branding={buildBranding()} spotify={spotify} />)

    fireEvent.click(screen.getByText('Se reconnecter à Spotify'))
    expect(spotify.reconnect).toHaveBeenCalledTimes(1)
  })

  it('disables the button and shows a connecting label while reconnecting', () => {
    render(<AdminTab branding={buildBranding()} spotify={buildSpotify({ status: 'connecting' })} />)

    const button = screen.getByText('Reconnexion…')
    expect(button).toBeDisabled()
  })

  it('surfaces the error message when reconnection fails', () => {
    render(
      <AdminTab
        branding={buildBranding()}
        spotify={buildSpotify({ status: 'error', error: { code: 'invalid_token', message: 'Reconnecte-toi.' } })}
      />,
    )

    expect(screen.getByText('Reconnecte-toi.')).toBeInTheDocument()
  })
})

describe('AdminTab — playlist selection', () => {
  const URL_A = 'https://open.spotify.com/playlist/5eSughP8saBliiTFVGnxEO'

  function renderWithOnePlaylist() {
    localStorage.setItem('cbt_playlists', JSON.stringify([{ id: 'a', url: URL_A, name: 'Zouk' }]))
    return render(<AdminTab branding={buildBranding()} />)
  }

  it('keeps an unticked playlist unticked after remounting', () => {
    const { unmount } = renderWithOnePlaylist()

    fireEvent.click(screen.getByLabelText('Inclure Zouk'))
    unmount()
    render(<AdminTab branding={buildBranding()} />)

    expect(screen.getByLabelText('Inclure Zouk')).not.toBeChecked()
  })

  it('shows the selected playlists out of the total', () => {
    renderWithOnePlaylist()
    expect(screen.getByText('1/1')).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Inclure Zouk'))
    expect(screen.getByText('0/1')).toBeInTheDocument()
  })

  it('selects and deselects all', () => {
    renderWithOnePlaylist()

    fireEvent.click(screen.getByText('Tout désélectionner'))
    expect(screen.getByLabelText('Inclure Zouk')).not.toBeChecked()

    fireEvent.click(screen.getByText('Tout sélectionner'))
    expect(screen.getByLabelText('Inclure Zouk')).toBeChecked()
  })
})

describe('AdminTab — broken playlists', () => {
  function renderWithPlaylist(extra = {}) {
    localStorage.setItem(
      'cbt_playlists',
      JSON.stringify([{ id: 'a', url: 'u', name: 'Zouk', selected: true, ...extra }]),
    )
    return render(<AdminTab branding={buildBranding()} />)
  }

  it('flags a broken playlist on open and blocks ticking it', async () => {
    const check = vi.spyOn(spotifyService, 'checkPlaylist').mockResolvedValue('broken')
    renderWithPlaylist()

    expect(await screen.findByText('Inaccessible via Spotify')).toBeInTheDocument()
    expect(screen.getByLabelText('Inclure Zouk')).toBeDisabled()
    expect(screen.getByLabelText('Inclure Zouk')).not.toBeChecked()
    expect(screen.getByText('0/1')).toBeInTheDocument()
    check.mockRestore()
  })

  it('shows "not checked yet" and stays tickable when the check is inconclusive', async () => {
    const check = vi.spyOn(spotifyService, 'checkPlaylist').mockResolvedValue('unknown')
    renderWithPlaylist()

    await vi.waitFor(() => expect(check).toHaveBeenCalledWith('a'))
    expect(screen.getByText('Pas encore vérifiée')).toBeInTheDocument()
    expect(screen.getByLabelText('Inclure Zouk')).toBeEnabled()
    check.mockRestore()
  })

  it('checks a newly added playlist', async () => {
    const check = vi.spyOn(spotifyService, 'checkPlaylist').mockResolvedValue('broken')
    const meta = vi.spyOn(spotifyService, 'fetchPlaylistMeta').mockResolvedValue({ name: 'Editorial' })
    render(<AdminTab branding={buildBranding()} />)

    fireEvent.change(screen.getByPlaceholderText('Coller un lien de playlist Spotify…'), {
      target: { value: 'https://open.spotify.com/playlist/5eSughP8saBliiTFVGnxEO' },
    })
    fireEvent.click(screen.getByText('Ajouter'))

    expect(await screen.findByText('Inaccessible via Spotify')).toBeInTheDocument()
    expect(check).toHaveBeenCalledWith('5eSughP8saBliiTFVGnxEO')
    check.mockRestore()
    meta.mockRestore()
  })
})

describe('AdminTab — new party', () => {
  it.each([
    [true, 1],
    [false, 0],
  ])('when the confirmation returns %s, starts a new party %i time(s)', (answer, calls) => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(answer)
    const onNewParty = vi.fn()
    render(<AdminTab branding={buildBranding()} onNewParty={onNewParty} />)

    fireEvent.click(screen.getByText('Nouvelle partie'))

    expect(onNewParty).toHaveBeenCalledTimes(calls)
    confirm.mockRestore()
  })
})

describe('AdminTab — guest Wi-Fi', () => {
  it('saves the network name and password', () => {
    render(<AdminTab branding={buildBranding()} />)

    fireEvent.change(screen.getByPlaceholderText('Nom du réseau'), { target: { value: 'Maison' } })
    fireEvent.change(screen.getByPlaceholderText('Mot de passe'), { target: { value: 'secret' } })
    fireEvent.submit(screen.getByPlaceholderText('Nom du réseau').closest('form'))

    expect(localStorage.getItem('cbt_wifi_ssid')).toBe('Maison')
    expect(localStorage.getItem('cbt_wifi_password')).toBe('secret')
  })
})
