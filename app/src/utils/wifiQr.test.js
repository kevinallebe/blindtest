import { describe, expect, it } from 'vitest'
import { wifiQrValue } from './wifiQr.js'

describe('wifiQrValue', () => {
  it('encodes a protected network', () => {
    expect(wifiQrValue({ ssid: 'Maison', password: 'secret' })).toBe('WIFI:T:WPA;S:Maison;P:secret;;')
  })

  it('encodes an open network', () => {
    expect(wifiQrValue({ ssid: 'Maison', password: '' })).toBe('WIFI:T:nopass;S:Maison;;')
  })

  it('escapes reserved characters', () => {
    expect(wifiQrValue({ ssid: 'a;b', password: 'c:d\\e' })).toBe('WIFI:T:WPA;S:a\\;b;P:c\\:d\\\\e;;')
  })
})
