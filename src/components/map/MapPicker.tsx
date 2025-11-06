'use client';

import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, Circle, useMap, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet default icon issue with Next.js
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom icon untuk marker lokasi real-time (biru)
const locationIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Custom icon untuk marker yang dipilih (merah)
const selectedIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

interface MapPickerProps {
  latitude: number;
  longitude: number;
  radius: number;
  onLocationChange: (lat: number, lng: number) => void;
  height?: string;
}

interface SearchResult {
  display_name: string;
  lat: string;
  lon: string;
}

function LocationMarker({
  position,
  onLocationChange,
  isRealtime = false
}: {
  position: [number, number];
  onLocationChange: (lat: number, lng: number) => void;
  isRealtime?: boolean;
}) {
  useMapEvents({
    click(e) {
      onLocationChange(e.latlng.lat, e.latlng.lng);
    },
  });

  return (
    <Marker position={position} icon={isRealtime ? locationIcon : selectedIcon}>
      <Popup>
        <div>
          <strong>{isRealtime ? 'Lokasi Real-time' : 'Lokasi Terpilih'}</strong><br />
          Lat: {position[0].toFixed(6)}<br />
          Lng: {position[1].toFixed(6)}
        </div>
      </Popup>
    </Marker>
  );
}

// Component to update map center when position changes
function MapUpdater({ center, shouldUpdate }: { center: [number, number]; shouldUpdate: boolean }) {
  const map = useMap();

  useEffect(() => {
    if (shouldUpdate) {
      map.setView(center, 16);
    }
  }, [center, map, shouldUpdate]);

  return null;
}

// Real-time location tracker
function RealTimeLocationTracker({
  onLocationFound
}: {
  onLocationFound: (lat: number, lng: number, accuracy: number) => void;
}) {
  const map = useMap();

  useEffect(() => {
    let watchId: number;

    if (navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          onLocationFound(
            position.coords.latitude,
            position.coords.longitude,
            position.coords.accuracy
          );
        },
        (error) => {
          console.error('Geolocation error:', error);
        },
        {
          enableHighAccuracy: true,
          timeout: 30000,
          maximumAge: 10000
        }
      );
    }

    return () => {
      if (watchId) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [map, onLocationFound]);

  return null;
}

export default function MapPicker({
  latitude,
  longitude,
  radius,
  onLocationChange,
  height = '400px',
}: MapPickerProps) {
  const [mounted, setMounted] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [showRealtimeLocation, setShowRealtimeLocation] = useState(false);
  const [realtimePosition, setRealtimePosition] = useState<[number, number] | null>(null);
  const [selectedPosition, setSelectedPosition] = useState<[number, number]>([latitude, longitude]);
  const [shouldUpdateMap, setShouldUpdateMap] = useState(false);

  useEffect(() => {
    // Small delay to ensure proper mounting and prevent double initialization
    const timer = setTimeout(() => {
      setMounted(true);
    }, 150);

    return () => {
      clearTimeout(timer);
      setMounted(false);
    };
  }, []);

  useEffect(() => {
    setSelectedPosition([latitude, longitude]);
  }, [latitude, longitude]);

  const handleRealTimeLocation = (lat: number, lng: number) => {
    setRealtimePosition([lat, lng]);
  };

  const handleLocationClick = (lat: number, lng: number) => {
    setSelectedPosition([lat, lng]);
    onLocationChange(lat, lng);
    setShouldUpdateMap(false);
  };

  const parseCoordinates = (input: string): { lat: number; lng: number } | null => {
    const parts = input.split(',').map(s => s.trim());
    if (parts.length === 2) {
      const lat = parseFloat(parts[0]);
      const lng = parseFloat(parts[1]);
      if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        return { lat, lng };
      }
    }
    return null;
  };

  const handleSearch = async () => {
    const trimmedInput = searchInput.trim();
    if (!trimmedInput) {
      alert('Masukkan nama tempat atau koordinat!');
      return;
    }

    // Cek apakah input adalah koordinat
    const coords = parseCoordinates(trimmedInput);
    if (coords) {
      setSelectedPosition([coords.lat, coords.lng]);
      onLocationChange(coords.lat, coords.lng);
      setShouldUpdateMap(true);
      setSearchResults([]);
      return;
    }

    // Cari berdasarkan nama
    setIsSearching(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(trimmedInput)}&limit=5`
      );
      const results = await response.json();
      setSearchResults(results);
    } catch (error) {
      console.error('Search error:', error);
      alert('Gagal mencari lokasi. Silakan coba lagi.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectSearchResult = (result: SearchResult) => {
    const lat = parseFloat(result.lat);
    const lng = parseFloat(result.lon);
    setSelectedPosition([lat, lng]);
    onLocationChange(lat, lng);
    setShouldUpdateMap(true);
    setSearchResults([]);
    setSearchInput('');
  };

  const handleUseMyLocation = () => {
    // Cek apakah sudah ada real-time position
    if (realtimePosition) {
      setSelectedPosition(realtimePosition);
      onLocationChange(realtimePosition[0], realtimePosition[1]);
      setShouldUpdateMap(true);
      return;
    }

    // Jika belum, ambil lokasi saat ini langsung
    if (!navigator.geolocation) {
      alert('Geolocation tidak didukung oleh browser Anda.');
      return;
    }

    setIsGettingLocation(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setSelectedPosition([lat, lng]);
        onLocationChange(lat, lng);
        setShouldUpdateMap(true);
        // Simpan juga ke realtime position
        setRealtimePosition([lat, lng]);
        setIsGettingLocation(false);
      },
      (error) => {
        console.error('Error getting location:', error);
        let errorMessage = 'Gagal mendapatkan lokasi Anda.';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Izin akses lokasi ditolak. Silakan aktifkan izin lokasi di browser.';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Informasi lokasi tidak tersedia.';
            break;
          case error.TIMEOUT:
            errorMessage = 'Waktu habis saat mencoba mendapatkan lokasi.';
            break;
        }
        alert(errorMessage);
        setIsGettingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  if (!mounted) {
    return (
      <div
        style={{ height }}
        className="bg-gray-100 rounded-lg flex items-center justify-center"
      >
        <p className="text-gray-500">Loading map...</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Search Bar */}
      <div className="bg-white p-3 rounded-lg border border-gray-300 space-y-2">
        <div className="flex gap-2">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Cari nama tempat atau koordinat (lat, lng)"
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm text-black focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <button
            type="button"
            onClick={handleSearch}
            disabled={isSearching}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-blue-400 text-sm font-medium"
          >
            {isSearching ? 'Mencari...' : 'Cari'}
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowRealtimeLocation(!showRealtimeLocation)}
            className={`flex-1 px-3 py-1.5 rounded-md text-xs font-medium ${
              showRealtimeLocation
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {showRealtimeLocation ? '✓ Tracking Aktif' : 'Aktifkan Tracking'}
          </button>
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={isGettingLocation}
            className="flex-1 px-3 py-1.5 bg-green-100 text-green-700 hover:bg-green-200 disabled:bg-gray-200 disabled:text-gray-500 disabled:cursor-not-allowed rounded-md text-xs font-medium"
          >
            {isGettingLocation ? (
              <>
                <span className="inline-block animate-spin mr-1">⏳</span>
                Mendapatkan Lokasi...
              </>
            ) : (
              '📍 Gunakan Lokasi Saya'
            )}
          </button>
        </div>

        <p className="text-xs text-gray-500">
          💡 Contoh: "Jakarta" atau "-6.2088, 106.8456" | 📍 Klik pada map untuk memilih lokasi
        </p>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div className="max-h-40 overflow-y-auto border border-gray-200 rounded-md">
            {searchResults.map((result, index) => (
              <div
                key={index}
                onClick={() => handleSelectSearchResult(result)}
                className="p-2 hover:bg-gray-50 cursor-pointer border-b last:border-b-0 text-xs"
              >
                <strong className="text-gray-900">{result.display_name}</strong>
                <br />
                <span className="text-gray-500">
                  Lat: {parseFloat(result.lat).toFixed(4)}, Lng: {parseFloat(result.lon).toFixed(4)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Current Location Info */}
      <div className="bg-blue-50 p-2 rounded-md border border-blue-200">
        <p className="text-xs text-blue-900">
          <strong>Koordinat Terpilih:</strong> {selectedPosition[0].toFixed(6)}, {selectedPosition[1].toFixed(6)}
        </p>
      </div>

      {/* Map Container */}
      <div style={{ height }} className="rounded-lg overflow-hidden border border-gray-300">
        <MapContainer
          center={selectedPosition}
          zoom={15}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapUpdater center={selectedPosition} shouldUpdate={shouldUpdateMap} />
          <LocationMarker
            position={selectedPosition}
            onLocationChange={handleLocationClick}
            isRealtime={false}
          />
          {showRealtimeLocation && <RealTimeLocationTracker onLocationFound={handleRealTimeLocation} />}
          {showRealtimeLocation && realtimePosition && (
            <Marker position={realtimePosition} icon={locationIcon}>
              <Popup>
                <div>
                  <strong>Lokasi Real-time Anda</strong><br />
                  Lat: {realtimePosition[0].toFixed(6)}<br />
                  Lng: {realtimePosition[1].toFixed(6)}
                </div>
              </Popup>
            </Marker>
          )}
          <Circle
            center={selectedPosition}
            radius={radius}
            pathOptions={{
              color: 'red',
              fillColor: 'red',
              fillOpacity: 0.2
            }}
          />
        </MapContainer>
      </div>
    </div>
  );
}
