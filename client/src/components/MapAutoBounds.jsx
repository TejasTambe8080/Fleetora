import { useEffect } from 'react';
import { useMap } from 'react-leaflet';

export default function MapAutoBounds({ positions = [], center }) {
  const map = useMap();

  useEffect(() => {
    if (Array.isArray(positions) && positions.length >= 2) {
      map.fitBounds(positions, { padding: [36, 36] });
    } else if (Array.isArray(center) && center.length === 2) {
      map.setView(center, map.getZoom());
    }
  }, [map, JSON.stringify(positions), JSON.stringify(center)]);

  return null;
}
