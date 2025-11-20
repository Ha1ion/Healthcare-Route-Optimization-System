import React, { useState, useRef, useEffect } from 'react';
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  Tooltip,
  useMapEvents,
  Marker,
  Polyline
} from 'react-leaflet';
import { LuSearch, LuClock, LuMap, LuLayers, LuCrosshair, LuSettings } from 'react-icons/lu';

import { Icon } from 'leaflet';
import markerIconPng from 'leaflet/dist/images/marker-icon.png';


// === IMPORT VRP API ===
import {
  vrpGetState,
  vrpAddEmergency,
  vrpRandomNearDepot,
  vrpRebuildRoutes,
} from '../services/api';

// Tile layers
const tileLayers = {
  standard: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  },
  toner: {
    url: "https://tiles.stadiamaps.com/tiles/stamen_toner_lite/{z}/{x}/{y}{r}.png",
    attribution: '&copy; <a href="https://www.stadiamaps.com/" target="_blank">Stadia Maps</a>, &copy; <a href="https://www.stamen.com/" target="_blank">Stamen Design</a>'
  }
};

// Marker icon
const userIcon = new Icon({
  iconUrl: markerIconPng,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

const dataPoints = [
  { pos: [24.163, 120.643], val: 320, name: "台中市 - 西屯區" },
  { pos: [24.137, 120.643], val: 500, name: "台中市 - 南屯區" },
  { pos: [24.183, 120.693], val: 120, name: "台中市 - 北屯區" },
  { pos: [24.147, 120.673], val: 80, name: "台中市 - 中區" },
  { pos: [24.120, 120.670], val: 154, name: "國立中興大學" },
];

const carColors = ["blue", "purple", "darkgreen", "cadetblue", "black", "brown", "darkred", "darkblue"];

const formatTime = (timestamp) => {
  if (!timestamp) return '-';
  const d = new Date(timestamp * 1000);
  return d.toLocaleTimeString('zh-TW', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

// Map click handler
const MapClickHandler = ({ onMapClick }) => {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng);
    },
  });
  return null;
};

const MapPage = () => {
  const mapCenter = [24.155, 120.67];
  const mapRef = useRef(null);

  // --- UI state ---
  const [queryLocation, setQueryLocation] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [showDataPoints, setShowDataPoints] = useState(true);
  const [currentLayer, setCurrentLayer] = useState('standard');

  // --- VRP state dari backend ---
  const [vrpState, setVrpState] = useState(null);
  const [autoAnimate, setAutoAnimate] = useState(true);  // true = polling otomatis
  const [loadingVrp, setLoadingVrp] = useState(false);
  const [trafficModel, setTrafficModel] = useState("best_guess");
  const [useApi, setUseApi] = useState(true);
  const [rebuildLoading, setRebuildLoading] = useState(false);

  // --- Derived values dari vrpState ---
  const simTimeStr = vrpState?.sim_time ? formatTime(vrpState.sim_time) : '-';

  const getEtasForCar = (carIndex) => {
    if (!vrpState || !vrpState.etas) return [];
    const list = vrpState.etas[carIndex];
    return list || [];
  };

  const getEtaForPatient = (patientId) => {
    // patientId di backend: node index = 1..N
    if (!vrpState || !vrpState.etas) return null;
    for (const [carIndexStr, stops] of Object.entries(vrpState.etas)) {
      const hit = stops.find(s => s.patient_id === patientId + 1);
      if (hit) {
        return {
          carIndex: Number(carIndexStr),
          eta: hit.eta,
        };
      }
    }
    return null;
  };


  // ==== FETCH VRP STATE + POLLING UNTUK ANIMASI ====
  useEffect(() => {
    let intervalId = null;

    const fetchState = async () => {
      try {
        setLoadingVrp(true);
        const resp = await vrpGetState();
        setVrpState(resp.data);
      } catch (err) {
        console.error('Gagal fetch VRP state:', err);
      } finally {
        setLoadingVrp(false);
      }
    };

    // initial load
    fetchState();

    if (autoAnimate) {
      intervalId = setInterval(fetchState, 1000); // poll tiap 1 detik
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [autoAnimate]);

  // --- FR1.1 Query button (sementara hanya alert) ---
  const handleMapClick = (latlng) => {
    console.log('Map clicked:', latlng);
    setQueryLocation(latlng);
  };

  const handleQuery = () => {
    if (!queryLocation) {
      alert('請先在地圖上點擊一個位置！');
      return;
    }
    alert(`(FR1.1 查詢)\n地點: ${queryLocation.lat.toFixed(4)}, ${queryLocation.lng.toFixed(4)}`);
  };

  // --- Map controls ---
  const handleToggleLayer = () => {
    const nextLayer = currentLayer === 'standard' ? 'toner' : 'standard';
    setCurrentLayer(nextLayer);
  };

  const handleRebuildRoutes = async () => {
    try {
      setRebuildLoading(true);
      const numCars = vrpState?.cars?.length || 6;
      const numPatients = vrpState?.patients?.length || 12;
      await vrpRebuildRoutes(numCars, numPatients, useApi, trafficModel);
      // setelah rebuild, paksa refresh sekali
      const resp = await vrpGetState();
      setVrpState(resp.data);
    } catch (err) {
      console.error("Gagal rebuild routes:", err);
      alert("Gagal rebuild routes. Cek console/log backend.");
    } finally {
      setRebuildLoading(false);
    }
  };

  const handleLocateUser = () => {
    if (!navigator.geolocation) {
      alert("你的瀏覽器不支援地理定位");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const userLatLng = [latitude, longitude];

        setUserLocation(userLatLng);

        if (mapRef.current) {
          mapRef.current.flyTo(userLatLng, 15);
        }
        console.log("定位成功:", userLatLng);
      },
      () => {
        alert("無法獲取你的位置");
      }
    );
  };

  const handleToggleDataPoints = () => {
    setShowDataPoints(!showDataPoints);
  };

  // (Opsional) contoh: klik tombol untuk menambah emergency random dekat depot
  const handleAddRandomEmergency = async () => {
    try {
      const resp = await vrpRandomNearDepot();
      const { lat, lon } = resp.data;
      await vrpAddEmergency(lat, lon, 'critical');
      // force refresh state sekali
      const s = await vrpGetState();
      setVrpState(s.data);
    } catch (err) {
      console.error('Gagal add emergency:', err);
    }
  };

  // Ambil data VRP untuk digambar
  const depot = vrpState?.depot || [24.1477, 120.6736];
  const patients = vrpState?.patients || [];
  const carSeqPositions = vrpState?.car_seq_positions || [];
  const carPositions = vrpState?.car_positions || [];
  const carProgress = vrpState?.car_progress || [];

  return (
    <div className="h-full w-full relative">

      {/* Query box */}
      <div className="absolute top-4 left-4 w-[300px] bg-white z-[401] rounded-xl shadow-lg p-5 border border-gray-100">
        <h4 className="text-lg font-bold text-gray-800 mb-1 mt-0">空間查詢 (FR1.1)</h4>
        <p className="text-xs text-gray-500 mb-4 leading-relaxed">請先在地圖上點擊一個位置，然後輸入時間並查詢。</p>

        <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 mb-3 text-gray-600">
          <LuClock className="text-gray-400" />
          <input type="time" defaultValue="15:00" className="bg-transparent border-none outline-none w-full text-sm font-medium text-gray-700" />
        </div>

        <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 mb-3 text-gray-600">
          <LuMap className="text-gray-400" />
          <input
            type="text"
            placeholder="點擊地圖以選擇位置"
            readOnly
            value={queryLocation ? `${queryLocation.lat.toFixed(4)}, ${queryLocation.lng.toFixed(4)}` : ''}
            className="bg-transparent border-none outline-none w-full text-sm font-medium text-gray-700 placeholder-gray-400"
          />
        </div>

        <button
          className="w-full flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white font-medium py-2 px-4 rounded-lg transition-colors shadow-sm"
          onClick={handleQuery}
        >
          <LuSearch /> 查詢負責車輛
        </button>

        <hr className="my-4 border-gray-100" />

        <p className="text-xs font-semibold text-gray-500 mb-2">VRP 模擬狀態：</p>
        <ul className="text-[11px] text-gray-600 space-y-1 pl-0 list-none">
          <li>Patients: {patients.length}</li>
          <li>Cars: {carPositions.length}</li>
          <li>Auto animate: {autoAnimate ? 'ON' : 'OFF'}</li>
          <li>Sim time: {simTimeStr}</li>
          <li>{loadingVrp ? '更新中...' : ''}</li>
        </ul>

        <button
          className="w-full mt-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded transition-colors"
          onClick={() => setAutoAnimate(!autoAnimate)}
        >
          {autoAnimate ? 'Pause Animation' : 'Resume Animation'}
        </button>

        <hr className="my-3 border-gray-100" />

        <div className="text-xs font-semibold text-gray-500 mb-2">Traffic Settings (FR3)</div>
        <div className="text-[11px] text-gray-600">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={useApi}
              onChange={(e) => setUseApi(e.target.checked)}
              className="rounded text-brand-600 focus:ring-brand-500"
            />
            Use Google Maps API (traffic)
          </label>

          <label className="block mt-2">
            <span className="mr-2">Traffic model:</span>
            <select
              value={trafficModel}
              onChange={(e) => setTrafficModel(e.target.value)}
              className="bg-gray-50 border border-gray-200 rounded px-2 py-1 outline-none focus:border-brand-500"
            >
              <option value="best_guess">best_guess</option>
              <option value="pessimistic">pessimistic</option>
              <option value="optimistic">optimistic</option>
            </select>
          </label>

          <button
            className="w-full mt-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded transition-colors disabled:opacity-50"
            onClick={handleRebuildRoutes}
            disabled={rebuildLoading}
          >
            {rebuildLoading ? 'Rebuilding with traffic...' : 'Rebuild routes (VRP)'}
          </button>
        </div>

        <button
          className="w-full mt-3 py-1.5 text-xs font-medium text-brand-600 bg-brand-50 hover:bg-brand-100 rounded transition-colors border border-brand-200"
          onClick={handleAddRandomEmergency}
        >
          + Add Random Emergency (Demo)
        </button>

      </div>

      {/* Map controls (top-right) */}
      <div className="absolute top-4 right-4 z-[401] flex flex-col bg-white rounded-lg shadow-md border border-gray-100 overflow-hidden">
        <button onClick={handleToggleLayer} title="切換地圖風格" className="p-2.5 text-gray-500 hover:text-gray-900 hover:bg-gray-50 transition-colors border-b border-gray-100">
          <LuLayers className="w-5 h-5" />
        </button>
        <button onClick={handleLocateUser} title="定位到我的位置" className="p-2.5 text-gray-500 hover:text-gray-900 hover:bg-gray-50 transition-colors border-b border-gray-100">
          <LuCrosshair className="w-5 h-5" />
        </button>
        <button
          onClick={handleToggleDataPoints}
          title="切換資料點"
          className={`p-2.5 transition-colors ${!showDataPoints ? 'text-gray-300' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'}`}
        >
          <LuSettings className="w-5 h-5" />
        </button>
      </div>

      <MapContainer
        ref={mapRef}
        center={mapCenter}
        zoom={13}
        style={{ height: "100%", width: "100%", zIndex: 0 }}
        scrollWheelZoom={true}
      >
        <TileLayer
          key={currentLayer}
          url={tileLayers[currentLayer].url}
          attribution={tileLayers[currentLayer].attribution}
        />

        <MapClickHandler onMapClick={handleMapClick} />

        {/* Depot marker */}
        <Marker position={depot} icon={userIcon}>
          <Popup>Depot / Hospital</Popup>
        </Marker>

        {/* Patients (dari backend VRP) */}
        {patients.map((p) => {
          const [lat, lon] = p.location;
          const emergency = p.emergency || 'normal';
          const color = emergency === 'normal' ? 'green' : (emergency === 'urgent' ? 'orange' : 'red');
          const etaInfo = getEtaForPatient(p.id);

          return (
            <CircleMarker
              key={`patient-${p.id}`}
              center={[lat, lon]}
              radius={6}
              pathOptions={{ color, fillColor: color, fillOpacity: 0.9 }}
            >
              <Popup>
                <div><strong>Patient {p.id}</strong></div>
                <div>Emergency: {emergency}</div>
                {etaInfo ? (
                  <div>
                    ETA: {formatTime(etaInfo.eta)} （Car {etaInfo.carIndex}）
                  </div>
                ) : (
                  <div>ETA: -</div>
                )}
              </Popup>
            </CircleMarker>
          );
        })}

        {/* Car routes (polyline sisa rute) */}
        {carSeqPositions.map((seq, ci) => {
          if (!seq || seq.length < 2) return null;
          const color = carColors[ci % carColors.length];
          const prog = carProgress[ci] || 0;
          const remaining = seq.slice(Math.min(prog, seq.length - 1));
          if (remaining.length < 2) return null;
          return (
            <Polyline
              key={`route-${ci}`}
              positions={remaining}
              pathOptions={{ color, weight: 3, opacity: 0.9 }}
            />
          );
        })}

        {/* Car markers */}
        {carPositions.map((pos, ci) => (
          <Marker key={`car-${ci}`} position={pos} icon={userIcon}>
            <Popup>Car {ci}</Popup>
          </Marker>
        ))}

        {/* Dummy data overlay (tetap bisa dipakai) */}
        {showDataPoints && dataPoints.map(point => (
          <CircleMarker
            key={point.name}
            center={point.pos}
            radius={15}
            pathOptions={{ color: '#3388ff', fillColor: '#3388ff', fillOpacity: 0.3 }}
          >
            <Popup><b>{point.name}</b><br />數值: {point.val}</Popup>
            <Tooltip permanent direction="center" className="map-label">
              <div>{point.val}</div>
            </Tooltip>
          </CircleMarker>
        ))}

        {/* User location marker */}
        {userLocation && (
          <Marker position={userLocation} icon={userIcon}>
            <Popup>你的位置</Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
};

export default MapPage;
