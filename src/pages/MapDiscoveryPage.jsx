/**
 * Map Discovery Page
 * Full page for Map Business Discovery feature
 */

import { MapDiscoveryProvider } from '../context/MapDiscoveryContext'
import { MapDiscoveryPanel } from '../components/mapDiscovery'

export default function MapDiscoveryPage({ setActiveTab }) {
  return (
    <MapDiscoveryProvider>
      <MapDiscoveryPanel />
    </MapDiscoveryProvider>
  )
}
