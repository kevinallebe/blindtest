// Format reconnu par l'appareil photo des téléphones pour rejoindre un réseau.
const escape = (value) => value.replace(/[\\;,:"]/g, '\\$&')

export function wifiQrValue({ ssid, password }) {
  const security = password ? `T:WPA;S:${escape(ssid)};P:${escape(password)};` : `T:nopass;S:${escape(ssid)};`
  return `WIFI:${security};`
}
