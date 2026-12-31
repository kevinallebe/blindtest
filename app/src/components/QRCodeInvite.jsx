import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { getWifi } from '../services/adminConfig.js'
import { wifiQrValue } from '../utils/wifiQr.js'
import './QRCodeInvite.css'

const TABS = {
  wifi: {
    label: 'Wi-Fi',
    title: 'Connecte-toi au Wi-Fi',
    subtitle: 'Scanne ce QR code avec ton téléphone pour rejoindre le réseau',
    steps: ["Ouvre l'appareil photo", 'Scanne le code', 'Rejoins le réseau'],
  },
  buzzer: {
    label: 'Buzzer',
    title: 'Rejoins la partie !',
    subtitle: 'Scanne ce QR code avec ton téléphone pour buzzer',
    steps: ["Ouvre l'appareil photo", 'Scanne le code', 'Tu es prêt à buzzer'],
  },
}

export default function QRCodeInvite({ onClose }) {
  const [wifi] = useState(() => getWifi())
  const hasWifi = wifi.ssid !== ''
  const [activeTab, setActiveTab] = useState(hasWifi ? 'wifi' : 'buzzer')
  const { title, subtitle, steps } = TABS[activeTab]
  const qrValue = activeTab === 'wifi' ? wifiQrValue(wifi) : import.meta.env.VITE_SOCKET_URL

  return (
    <div className="cbt-qr-overlay">
      <button type="button" className="cbt-qr-overlay__close" onClick={onClose}>
        Fermer
      </button>

      {hasWifi && (
        <div className="cbt-qr-overlay__tabs" role="tablist">
          {Object.entries(TABS).map(([id, tab]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              className="cbt-qr-overlay__tab"
              onClick={() => setActiveTab(id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      <div className="cbt-qr-overlay__heading">
        <div className="cbt-qr-overlay__title">{title}</div>
        <div className="cbt-qr-overlay__subtitle">{subtitle}</div>
      </div>

      <div className="cbt-qr-overlay__code">
        <QRCodeSVG value={qrValue} size={416} bgColor="transparent" fgColor="oklch(0.16 0.03 240)" />
      </div>

      <div className="cbt-qr-overlay__steps">
        {steps.map((label, index) => (
          <div key={label} className="cbt-qr-overlay__step">
            <div className="cbt-qr-overlay__step-number">{index + 1}</div>
            <div className="cbt-qr-overlay__step-label">{label}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
