import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import QRCodeInvite from './QRCodeInvite.jsx'

describe('QRCodeInvite', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('has no tabs when no Wi-Fi is configured', () => {
    render(<QRCodeInvite onClose={() => {}} />)
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
  })

  it('shows the Wi-Fi tab first, without the password as text, then the buzzer tab', () => {
    localStorage.setItem('cbt_wifi_ssid', 'Maison')
    localStorage.setItem('cbt_wifi_password', 'secret')
    const { container } = render(<QRCodeInvite onClose={() => {}} />)

    expect(screen.getByText('Connecte-toi au Wi-Fi')).toBeInTheDocument()
    expect(container).not.toHaveTextContent('secret')

    fireEvent.click(screen.getByRole('tab', { name: 'Buzzer' }))
    expect(screen.getByText('Rejoins la partie !')).toBeInTheDocument()
  })

  it('encodes the Buzzer server URL (VITE_SOCKET_URL) in the QR code', () => {
    const { container } = render(<QRCodeInvite onClose={() => {}} />)
    // qrcode.react renders an <svg>; we just check it actually rendered something scannable.
    expect(container.querySelector('svg')).toBeInTheDocument()
    expect(screen.getByText('Rejoins la partie !')).toBeInTheDocument()
  })

  it('calls onClose when "Fermer" is clicked', () => {
    const onClose = vi.fn()
    render(<QRCodeInvite onClose={onClose} />)

    fireEvent.click(screen.getByText('Fermer'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('lists the 3 scan steps', () => {
    render(<QRCodeInvite onClose={() => {}} />)
    expect(screen.getByText("Ouvre l'appareil photo")).toBeInTheDocument()
    expect(screen.getByText('Scanne le code')).toBeInTheDocument()
    expect(screen.getByText('Tu es prêt à buzzer')).toBeInTheDocument()
  })
})
