import { beforeEach, describe, expect, it } from 'vitest'
import {
  addPlaylist,
  getBlindtestInitials,
  getBlindtestName,
  getPlaylists,
  removePlaylist,
  setAllPlaylistsSelected,
  setBlindtestInitials,
  setBlindtestName,
  setPlaylistCheck,
  setPlaylistSelected,
} from './adminConfig.js'

const VALID_URL_A = 'https://open.spotify.com/playlist/5eSughP8saBliiTFVGnxEO?si=abc'
const VALID_URL_B = 'https://open.spotify.com/playlist/7pKfx3Bq9m1TzYh2LwNcXe'

beforeEach(() => {
  localStorage.clear()
})

describe('getPlaylists', () => {
  it('returns an empty array when nothing is stored', () => {
    expect(getPlaylists()).toEqual([])
  })
})

describe('addPlaylist', () => {
  it('adds a playlist parsed from a Spotify link', () => {
    const result = addPlaylist(VALID_URL_A)
    expect(result).toEqual([{ id: '5eSughP8saBliiTFVGnxEO', url: VALID_URL_A, name: null, selected: false }])
    expect(getPlaylists()).toEqual(result)
  })

  it('accumulates multiple distinct playlists', () => {
    addPlaylist(VALID_URL_A)
    const result = addPlaylist(VALID_URL_B)
    expect(result.map((p) => p.id)).toEqual(['5eSughP8saBliiTFVGnxEO', '7pKfx3Bq9m1TzYh2LwNcXe'])
  })

  it('rejects a duplicate playlist id', () => {
    addPlaylist(VALID_URL_A)
    expect(() => addPlaylist(VALID_URL_A)).toThrow('Cette playlist est déjà dans la liste.')
    expect(getPlaylists()).toHaveLength(1)
  })

  it('propagates the parser error on an invalid link', () => {
    expect(() => addPlaylist('not a url')).toThrow('Lien de playlist Spotify invalide')
    expect(getPlaylists()).toEqual([])
  })
})

describe('blindtest name/initials', () => {
  it('defaults to "Blindtest"/"BT" when nothing is stored', () => {
    expect(getBlindtestName()).toBe('Blindtest')
    expect(getBlindtestInitials()).toBe('BT')
  })

  it('round-trips a custom name', () => {
    setBlindtestName('  Soirée Kev & Oli  ')
    expect(getBlindtestName()).toBe('Soirée Kev & Oli')
  })

  it('falls back to the default when the name is cleared', () => {
    setBlindtestName('Custom')
    setBlindtestName('   ')
    expect(getBlindtestName()).toBe('Blindtest')
  })

  it('normalizes initials to uppercase and truncates to 2 characters', () => {
    setBlindtestInitials('kev')
    expect(getBlindtestInitials()).toBe('KE')
  })

  it('falls back to the default when the initials are cleared', () => {
    setBlindtestInitials('OK')
    setBlindtestInitials('  ')
    expect(getBlindtestInitials()).toBe('BT')
  })
})

describe('removePlaylist', () => {
  it('removes a playlist by id', () => {
    addPlaylist(VALID_URL_A)
    addPlaylist(VALID_URL_B)
    const result = removePlaylist('5eSughP8saBliiTFVGnxEO')
    expect(result.map((p) => p.id)).toEqual(['7pKfx3Bq9m1TzYh2LwNcXe'])
  })

  it('is a no-op when the id is not present', () => {
    addPlaylist(VALID_URL_A)
    const result = removePlaylist('doesNotExist12345678')
    expect(result).toHaveLength(1)
  })
})

describe('playlist selection', () => {
  it('treats playlists stored without a selection as selected', () => {
    localStorage.setItem('cbt_playlists', JSON.stringify([{ id: 'a', url: 'u', name: null }]))
    expect(getPlaylists()[0].selected).toBe(true)
  })

  it('persists the selection of a single playlist', () => {
    addPlaylist(VALID_URL_A)
    addPlaylist(VALID_URL_B)
    setPlaylistSelected('5eSughP8saBliiTFVGnxEO', true)
    expect(getPlaylists().map((p) => p.selected)).toEqual([true, false])
  })

  it('selects and deselects all playlists', () => {
    addPlaylist(VALID_URL_A)
    addPlaylist(VALID_URL_B)
    setAllPlaylistsSelected(true)
    expect(getPlaylists().map((p) => p.selected)).toEqual([true, true])
    setAllPlaylistsSelected(false)
    expect(getPlaylists().map((p) => p.selected)).toEqual([false, false])
  })
})

describe('broken playlists', () => {
  it('are skipped by "select all" and keep their selection once readable again', () => {
    addPlaylist(VALID_URL_A)
    addPlaylist(VALID_URL_B)
    setPlaylistCheck('5eSughP8saBliiTFVGnxEO', 'broken')
    setAllPlaylistsSelected(true)
    expect(getPlaylists().map((p) => p.selected)).toEqual([false, true])

    setPlaylistCheck('7pKfx3Bq9m1TzYh2LwNcXe', 'broken')
    setPlaylistCheck('7pKfx3Bq9m1TzYh2LwNcXe', 'ok')
    expect(getPlaylists()[1].selected).toBe(true)
  })
})
