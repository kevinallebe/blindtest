import { useEffect, useRef, useState } from 'react'
import {
  addPlaylist,
  getPlaylists,
  getSpotifyClientId,
  getWifi,
  removePlaylist,
  setAllPlaylistsSelected,
  setPlaylistCheck,
  setPlaylistSelected,
  setSpotifyClientId,
  setWifi,
  updatePlaylistName,
} from '../../services/adminConfig.js'
import { checkPlaylist, fetchPlaylistMeta } from '../../services/spotify.js'
import './AdminTab.css'

export default function AdminTab({ queue = {}, branding, spotify, onNewParty }) {
  const {
    stats = null,
    status: queueStatus = 'idle',
    error: queueError = null,
    warning: queueWarning = null,
    loadQueue = () => {},
  } = queue
  const [clientId, setClientId] = useState(() => getSpotifyClientId())
  const [savedClientId, setSavedClientId] = useState(false)

  const [nameDraft, setNameDraft] = useState(() => branding.name)
  const [initialsDraft, setInitialsDraft] = useState(() => branding.initials)
  const [savedBranding, setSavedBranding] = useState(false)

  const [wifiDraft, setWifiDraft] = useState(() => getWifi())
  const [savedWifi, setSavedWifi] = useState(false)

  const [playlists, setPlaylists] = useState(() => getPlaylists())
  const [playlistUrl, setPlaylistUrl] = useState('')
  const [playlistError, setPlaylistError] = useState(null)
  const fetchedNameIds = useRef(new Set())
  const checkedIds = useRef(new Set())
  const checkChain = useRef(Promise.resolve())

  // Résout le titre des playlists dont le nom n'a pas encore été chargé depuis Spotify.
  useEffect(() => {
    const missing = playlists.filter(
      (playlist) => playlist.name == null && !fetchedNameIds.current.has(playlist.id),
    )
    for (const playlist of missing) {
      fetchedNameIds.current.add(playlist.id)
      fetchPlaylistMeta(playlist.id)
        .then((meta) => setPlaylists(updatePlaylistName(playlist.id, meta.name)))
        .catch(() => {})
    }
  }, [playlists])

  // Vérifie chaque playlist à l'ouverture de l'onglet et à l'ajout, une à la fois pour ménager
  // l'API (limite de débit, rafraîchissements de token concurrents).
  useEffect(() => {
    for (const { id } of playlists) {
      if (checkedIds.current.has(id)) continue
      checkedIds.current.add(id)
      checkChain.current = checkChain.current.then(async () => {
        const result = await checkPlaylist(id)
        if (result === 'ok' || result === 'broken') setPlaylists(setPlaylistCheck(id, result))
      })
    }
  }, [playlists])

  function handleSaveClientId(event) {
    event.preventDefault()
    setSpotifyClientId(clientId)
    setSavedClientId(true)
    setTimeout(() => setSavedClientId(false), 2000)
  }

  function handleSaveBranding(event) {
    event.preventDefault()
    setNameDraft(branding.setName(nameDraft))
    setInitialsDraft(branding.setInitials(initialsDraft))
    setSavedBranding(true)
    setTimeout(() => setSavedBranding(false), 2000)
  }

  function handleSaveWifi(event) {
    event.preventDefault()
    setWifi(wifiDraft)
    setSavedWifi(true)
    setTimeout(() => setSavedWifi(false), 2000)
  }

  function handleAddPlaylist(event) {
    event.preventDefault()
    try {
      setPlaylists(addPlaylist(playlistUrl))
      setPlaylistUrl('')
      setPlaylistError(null)
    } catch (err) {
      setPlaylistError(err.message)
    }
  }

  function handleNewParty() {
    if (
      window.confirm(
        "Démarrer une nouvelle partie ? Les scores de la partie, les équipes et l'historique des morceaux joués seront effacés.",
      )
    ) {
      onNewParty()
    }
  }

  function handleRemovePlaylist(id) {
    checkedIds.current.delete(id)
    setPlaylists(removePlaylist(id))
  }

  return (
    <div className="cbt-admin-tab">
      {spotify && <SpotifyConnectionSection spotify={spotify} />}

      <section>
        <h3 className="cbt-admin-tab__label">Identité du blindtest</h3>
        <form className="cbt-admin-tab__row" onSubmit={handleSaveBranding}>
          <input
            className="cbt-admin-tab__input"
            value={nameDraft}
            onChange={(event) => setNameDraft(event.target.value)}
            placeholder="Nom du blindtest"
          />
          <input
            className="cbt-admin-tab__input cbt-admin-tab__input--initials"
            value={initialsDraft}
            onChange={(event) => setInitialsDraft(event.target.value)}
            placeholder="Initiales"
            maxLength={2}
          />
          <button type="submit" className="cbt-btn cbt-admin-tab__btn-save">
            {savedBranding ? 'Enregistré ✓' : 'Enregistrer'}
          </button>
        </form>
        <p className="cbt-admin-tab__hint">Affichés dans l'en-tête, à côté du logo.</p>
      </section>

      <section>
        <h3 className="cbt-admin-tab__label">Client ID Spotify</h3>
        <form className="cbt-admin-tab__row" onSubmit={handleSaveClientId}>
          <input
            className="cbt-admin-tab__input cbt-admin-tab__input--mono"
            value={clientId}
            onChange={(event) => setClientId(event.target.value)}
            placeholder="Client ID Spotify"
            spellCheck={false}
          />
          <button type="submit" className="cbt-btn cbt-admin-tab__btn-save">
            {savedClientId ? 'Enregistré ✓' : 'Enregistrer'}
          </button>
        </form>
        <p className="cbt-admin-tab__hint">Utilisé au prochain lancement de la connexion Spotify.</p>
      </section>

      <section>
        <h3 className="cbt-admin-tab__label">Wi-Fi des invités</h3>
        <form className="cbt-admin-tab__row" onSubmit={handleSaveWifi}>
          <input
            className="cbt-admin-tab__input"
            value={wifiDraft.ssid}
            onChange={(event) => setWifiDraft({ ...wifiDraft, ssid: event.target.value })}
            placeholder="Nom du réseau"
            spellCheck={false}
          />
          <input
            type="password"
            className="cbt-admin-tab__input"
            value={wifiDraft.password}
            onChange={(event) => setWifiDraft({ ...wifiDraft, password: event.target.value })}
            placeholder="Mot de passe"
            autoComplete="new-password"
          />
          <button type="submit" className="cbt-btn cbt-admin-tab__btn-save">
            {savedWifi ? 'Enregistré ✓' : 'Enregistrer'}
          </button>
        </form>
        <p className="cbt-admin-tab__hint">
          Affiché en QR code sur l'écran d'invitation. Laisse le nom vide pour masquer l'onglet Wi-Fi.
        </p>
      </section>

      <section>
        <h3 className="cbt-admin-tab__label">Playlists</h3>
        <form className="cbt-admin-tab__row" onSubmit={handleAddPlaylist}>
          <input
            className="cbt-admin-tab__input"
            value={playlistUrl}
            onChange={(event) => setPlaylistUrl(event.target.value)}
            placeholder="Coller un lien de playlist Spotify…"
          />
          <button type="submit" className="cbt-btn cbt-admin-tab__btn-add">
            Ajouter
          </button>
        </form>
        {playlistError && <p className="cbt-admin-tab__error">{playlistError}</p>}

        {playlists.length > 0 && (
          <div className="cbt-admin-tab__selection">
            <button
              type="button"
              className="cbt-admin-tab__btn-select"
              onClick={() => setPlaylists(setAllPlaylistsSelected(true))}
            >
              Tout sélectionner
            </button>
            <button
              type="button"
              className="cbt-admin-tab__btn-select"
              onClick={() => setPlaylists(setAllPlaylistsSelected(false))}
            >
              Tout désélectionner
            </button>
          </div>
        )}

        <ul className="cbt-admin-tab__playlists">
          {playlists.length === 0 && (
            <li className="cbt-admin-tab__playlists-empty">Aucune playlist pour l'instant.</li>
          )}
          {playlists.map((playlist) => (
            <li key={playlist.id} className="cbt-admin-tab__playlist">
              <input
                type="checkbox"
                className="cbt-admin-tab__checkbox"
                checked={playlist.selected && playlist.check !== 'broken'}
                disabled={playlist.check === 'broken'}
                onChange={(event) => setPlaylists(setPlaylistSelected(playlist.id, event.target.checked))}
                aria-label={`Inclure ${playlist.name ?? playlist.id}`}
              />
              <div className="cbt-admin-tab__playlist-info">
                <div className="cbt-admin-tab__playlist-primary">{playlist.name ?? playlist.id}</div>
                <div className="cbt-admin-tab__playlist-url">{playlist.url}</div>
                {playlist.check === 'broken' && (
                  <div className="cbt-admin-tab__playlist-broken">
                    <i className="bi bi-exclamation-triangle-fill" aria-hidden="true" /> Inaccessible via Spotify
                  </div>
                )}
                {!playlist.check && <div className="cbt-admin-tab__playlist-unchecked">Pas encore vérifiée</div>}
              </div>
              <button
                type="button"
                className="cbt-admin-tab__btn-remove"
                onClick={() => handleRemovePlaylist(playlist.id)}
              >
                Retirer
              </button>
            </li>
          ))}
        </ul>
      </section>

      <div className="cbt-admin-tab__footer">
        <Stat value={`${playlists.filter((playlist) => playlist.selected && playlist.check !== 'broken').length}/${playlists.length}`} label="Playlists" />
        {stats && <Stat value={stats.tracksLoaded} label="Morceaux chargés" />}
        {stats && <Stat value={stats.duplicatesRemoved} label="Doublons retirés" />}
        <button
          type="button"
          className="cbt-admin-tab__btn-reload"
          onClick={loadQueue}
          disabled={queueStatus === 'loading'}
        >
          {queueStatus === 'loading' ? 'Chargement…' : 'Recharger les playlists'}
        </button>
        {onNewParty && (
          <button
            type="button"
            className="cbt-admin-tab__btn-new-party"
            onClick={handleNewParty}
            disabled={queueStatus === 'loading'}
          >
            Nouvelle partie
          </button>
        )}
      </div>
      {queueStatus === 'error' && queueError && <p className="cbt-admin-tab__error">{queueError}</p>}
      {queueWarning && <p className="cbt-admin-tab__warning">{queueWarning}</p>}
    </div>
  )
}

function Stat({ value, label }) {
  return (
    <div className="cbt-admin-tab__stat">
      <div className="cbt-admin-tab__stat-value">{value}</div>
      <div className="cbt-admin-tab__stat-label">{label}</div>
    </div>
  )
}

// Epic 12 — recovery manuel pour les pannes de lecture qui ne redirigent pas vers l'écran
// "Se connecter" toutes seules (ex. 403 silencieux du SDK Web Playback en pleine soirée) :
// force un nouveau token + un nouveau device, sans toucher à la queue en cours ni aux scores.
function SpotifyConnectionSection({ spotify }) {
  const isConnecting = spotify.status === 'connecting'

  return (
    <section>
      <h3 className="cbt-admin-tab__label">Connexion Spotify</h3>
      <div className="cbt-admin-tab__row">
        <button type="button" className="cbt-btn cbt-admin-tab__btn-save" onClick={spotify.reconnect} disabled={isConnecting}>
          {isConnecting ? 'Reconnexion…' : 'Se reconnecter à Spotify'}
        </button>
      </div>
      <p className="cbt-admin-tab__hint">
        À utiliser si la lecture plante en pleine soirée (ex. erreur 403) — ne touche ni à la
        playlist en cours ni aux scores.
      </p>
      {spotify.status === 'error' && spotify.error && (
        <p className="cbt-admin-tab__error">{spotify.error.message}</p>
      )}
    </section>
  )
}
