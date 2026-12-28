export interface Coordinates {
  lat: number;
  lng: number;
}

/**
 * Default approximate coordinates for supported Karnataka localities
 * so distance calculations and OpenStreetMap pins work even before a worker
 * shares live GPS coordinates.
 */
export const LOCALITY_COORDS: Record<string, Coordinates> = {
  Indiranagar: { lat: 12.9784, lng: 77.6408 },
  Koramangala: { lat: 12.9352, lng: 77.6245 },
  Jayanagar: { lat: 12.9308, lng: 77.5838 },
  'HSR Layout': { lat: 12.9121, lng: 77.6446 },
  Whitefield: { lat: 12.9698, lng: 77.75 },
  Malleshwaram: { lat: 13.0031, lng: 77.5643 },
  Rajajinagar: { lat: 12.9982, lng: 77.553 },
  'BTM Layout': { lat: 12.9166, lng: 77.6101 },
  Mysuru: { lat: 12.2958, lng: 76.6394 },
  Mandya: { lat: 12.5218, lng: 76.8951 },
  Hassan: { lat: 13.0068, lng: 76.1004 },
  Shivamogga: { lat: 13.9299, lng: 75.5681 },
  Hubballi: { lat: 15.3647, lng: 75.124 },
  Mangaluru: { lat: 12.9141, lng: 74.856 },
};

/**
 * Calculates great-circle distance between two GPS points in kilometers (Haversine).
 */
export function getDistanceKm(a: Coordinates, b: Coordinates): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLng / 2) * Math.sin(dLng / 2) * Math.cos(lat1) * Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Math.round(R * c * 10) / 10;
}

export function getOpenStreetMapEmbedUrl(lat: number, lng: number): string {
  const delta = 0.02;
  const bbox = `${lng - delta}%2C${lat - delta}%2C${lng + delta}%2C${lat + delta}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`;
}
