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
import { LuSearch, LuClock, LuMap, LuLayers, LuCrosshair, LuSettings, LuPlus } from 'react-icons/lu';

import { Icon } from 'leaflet';
import L from 'leaflet';
import markerIconPng from 'leaflet/dist/images/marker-icon.png';

// === IMPORT VRP API ===
// Import additional API functions
import {
  vrpGetState,
  vrpAddEmergency,
  vrpRandomNearDepot,
  vrpRebuildRoutes,
  vrpResetSimulation,
  getPatients,
  createPatient,
  vrpSetPatientsAndBuildRoutes
} from '../services/api';

import BottomPanel from '../components/BottomPanel';

// ... (previous imports)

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

// Ambulance emoji icon using DivIcon
const ambulanceIcon = L.divIcon({
  html: '<div style="font-size: 32px; line-height: 1;">🚑</div>',
  className: 'ambulance-marker',
  iconSize: [32, 32],
  iconAnchor: [16, 16]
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
  const [showDataPoints, setShowDataPoints] = useState(false);
  const [currentLayer, setCurrentLayer] = useState('standard');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');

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

      // 1. Fetch patients from Main Backend (Postgres)
      const pRes = await getPatients();
      const dbPatients = pRes.data || [];

      // 2. Format for VRP Backend
      // Postgres doesn't have 'emergency' field yet, so default to 'normal'
      // or randomize for demo purposes if desired.
      const patientInputs = dbPatients.map(p => ({
        id: p.id,
        lat: p.lat,
        lon: p.lon,
        emergency: (p.status || 'normal').toLowerCase(),
        name: p.name
      }));

      // 3. Send to VRP Backend to set state
      const numCars = vrpState?.cars?.length || 6;
      await vrpSetPatientsAndBuildRoutes({
        patients: patientInputs,
        num_cars: numCars,
        use_api: useApi,
        traffic_model: trafficModel
      });

      // 4. Trigger Rebuild Routes
      await vrpRebuildRoutes(numCars, useApi, trafficModel);

      // 5. Force refresh state
      const resp = await vrpGetState();
      setVrpState(resp.data);
    } catch (err) {
      console.error("Gagal rebuild routes:", err);
      // alert("Gagal rebuild routes. Cek console/log backend.");
      // Use a more user-friendly message or ignore if it's just a lag
    } finally {
      setRebuildLoading(false);
    }
  };

  const handleReset = async () => {
    try {
      setRebuildLoading(true);
      await vrpResetSimulation();        // ⬅️ TANPA ARGUMEN
      const resp = await vrpGetState();
      setVrpState(resp.data);
    } catch (err) {
      console.error("Gagal reset:", err);
      alert("Gagal reset. Cek console/log backend.");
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

  // --- Emergency Modal State ---
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [emergencyForm, setEmergencyForm] = useState({
    name: '',
    address: '',
    lat: '',
    lon: ''
  });
  const [submittingEmergency, setSubmittingEmergency] = useState(false);

  const handleEmergencyChange = (e) => {
    const { name, value } = e.target;
    setEmergencyForm(prev => ({ ...prev, [name]: value }));
  };

  const handleManualEmergencySubmit = async (e) => {
    e.preventDefault();
    setSubmittingEmergency(true);
    try {
      // 1. Create in Postgres (DB)
      const payload = {
        name: emergencyForm.name,
        address: emergencyForm.address,
        status: 'Critical', // Forced critical for emergency button
        lat: parseFloat(emergencyForm.lat),
        lon: parseFloat(emergencyForm.lon)
      };
      const dbRes = await createPatient(payload);
      const newDbId = dbRes.data.id;

      // 2. Add to VRP (Dynamic Insertion)
      await vrpAddEmergency(
        payload.lat,
        payload.lon,
        'critical',
        payload.name,
        newDbId
      );

      // 3. Refresh State
      const s = await vrpGetState();
      setVrpState(s.data);

      setShowEmergencyModal(false);
      setEmergencyForm({ name: '', address: '', lat: '', lon: '' });
      alert('緊急病患已新增並指派救護車！');

    } catch (err) {
      console.error('Gagal add emergency:', err);
      alert('新增失敗: ' + err.message);
    } finally {
      setSubmittingEmergency(false);
    }
  };

  // (Optional) Button handler now just opens modal
  const handleOpenEmergencyModal = async () => {
    // Optional: pre-fill with random locaion near depot for convenience?
    // Or just leave empty. Let's pre-fill random for ease of demo if user wants
    try {
      const resp = await vrpRandomNearDepot();
      const { lat, lon } = resp.data;
      setEmergencyForm(prev => ({
        ...prev,
        lat: lat.toFixed(4),
        lon: lon.toFixed(4),
        name: `Emergency-${Math.floor(Math.random() * 1000)}`,
        address: 'Unknown Location'
      }));
    } catch (e) { /* ignore */ }

    setShowEmergencyModal(true);
  };

  // Ambil data VRP untuk digambar
  const depot = vrpState?.depot || [24.1477, 120.6736];
  const patients = vrpState?.patients || [];
  const carSeqPositions = vrpState?.car_seq_positions || [];
  const carPositions = vrpState?.car_positions || [];
  const carProgress = vrpState?.car_progress || [];

  // Search handler
  const handleSearch = (e) => {
    const query = e.target.value.toLowerCase();
    setSearchQuery(query);

    if (!query) return;

    // Search for patient: "patient1", "patient2", etc.
    if (query.startsWith('patient')) {
      const patientId = parseInt(query.replace('patient', ''));
      if (!isNaN(patientId)) {
        const patientMatch = patients.find(p => p.id === patientId);
        if (patientMatch && mapRef.current) {
          const [lat, lon] = patientMatch.location;
          mapRef.current.flyTo([lat, lon], 15);
          return;
        }
      }
    }

    // Search for car: "car0", "car1", etc.
    if (query.startsWith('car')) {
      const carIndex = parseInt(query.replace('car', ''));
      if (!isNaN(carIndex) && carIndex >= 0 && carIndex < carPositions.length && mapRef.current) {
        mapRef.current.flyTo(carPositions[carIndex], 15);
      }
    }
  };

  // Filter displayed items based on search
  const filteredPatients = searchQuery
    ? patients.filter(p => {
      const searchLower = searchQuery.toLowerCase();
      // Match "patient1", "patient2", etc.
      if (searchLower.startsWith('patient')) {
        const id = parseInt(searchLower.replace('patient', ''));
        return p.id === id;
      }
      // Match emergency level
      return p.emergency?.toLowerCase().includes(searchLower);
    })
    : patients;

  const filteredCars = searchQuery
    ? carPositions.filter((_, idx) => {
      const searchLower = searchQuery.toLowerCase();
      // Match "car0", "car1", etc.
      if (searchLower.startsWith('car')) {
        const carIdx = parseInt(searchLower.replace('car', ''));
        return idx === carIdx;
      }
      return false;
    })
    : carPositions;

  // Apply filter type
  let displayedPatients = filteredPatients;
  let displayedCars = filteredCars;

  if (filterType === 'critical') {
    displayedPatients = filteredPatients.filter(p => p.emergency === 'critical');
  } else if (filterType === 'urgent') {
    displayedPatients = filteredPatients.filter(p => p.emergency === 'urgent');
  } else if (filterType === 'normal') {
    displayedPatients = filteredPatients.filter(p => p.emergency === 'normal');
  } else if (filterType === 'patients') {
    displayedCars = [];
  } else if (filterType === 'cars') {
    displayedPatients = [];
  }

  return (
    <div className="h-full w-full relative bg-gray-100">

      {/* Floating Search Bar (Top Left) */}
      <div className="absolute top-6 left-6 z-[401] flex gap-3">
        <div className="bg-white rounded-xl shadow-lg shadow-gray-200/50 p-1.5 flex items-center w-[320px] border border-gray-100">
          <LuSearch className="text-gray-400 w-5 h-5 ml-2" />
          <input
            type="text"
            placeholder="Search: patient1, car0, critical..."
            value={searchQuery}
            onChange={handleSearch}
            className="w-full bg-transparent border-none outline-none text-sm px-3 py-2 text-gray-700 placeholder-gray-400"
          />
        </div>

        {/* Filter Dropdown */}
        <div className="bg-white rounded-xl shadow-lg shadow-gray-200/50 border border-gray-100">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-4 py-2.5 text-sm font-semibold text-gray-700 bg-transparent outline-none cursor-pointer hover:bg-gray-50 rounded-xl transition-colors"
          >
            <option value="all">Filter: All</option>
            <option value="critical">🔴 Critical</option>
            <option value="urgent">🟡 Urgent</option>
            <option value="normal">🟢 Normal</option>
            <option value="patients">👥 Patients Only</option>
            <option value="cars">🚗 Cars Only</option>
          </select>
        </div>
      </div>

      {/* Simulation Time Clock (Top Right) */}
      <div className="absolute top-6 right-6 z-[402] flex flex-col gap-3 items-end">
        {/* Clock Display */}
        <div className="bg-white/95 backdrop-blur-md rounded-xl shadow-lg shadow-gray-200/50 px-4 py-2 border border-gray-100">
          <div className="flex items-center gap-2">
            <LuClock className="text-brand-600 w-4 h-4" />
            <span className="text-sm font-semibold text-gray-700">time</span>
            <span className="text-lg font-bold text-gray-900">{simTimeStr}</span>
          </div>
        </div>

        {/* Map Controls */}
        <div className="flex flex-col bg-white rounded-xl shadow-lg shadow-gray-200/50 border border-gray-100 overflow-hidden">
          <button
            onClick={handleToggleLayer}
            className="group relative p-3 text-gray-500 hover:text-brand-600 hover:bg-brand-50 transition-colors border-b border-gray-100"
          >
            <LuLayers className="w-5 h-5" />
            <span className="absolute right-14 top-1/2 -translate-y-1/2 bg-white/95 backdrop-blur-md text-gray-800 text-sm font-medium px-3 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap pointer-events-none z-50 border border-gray-200 shadow-xl">
              切換地圖風格
            </span>
          </button>
          <button
            onClick={handleLocateUser}
            className="group relative p-3 text-gray-500 hover:text-brand-600 hover:bg-brand-50 transition-colors border-b border-gray-100"
          >
            <LuCrosshair className="w-5 h-5" />
            <span className="absolute right-14 top-1/2 -translate-y-1/2 bg-white/95 backdrop-blur-md text-gray-800 text-sm font-medium px-3 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap pointer-events-none z-50 border border-gray-200 shadow-xl">
              定位到我的位置
            </span>
          </button>
          <button
            onClick={handleToggleDataPoints}
            className={`group relative p-3 transition-colors ${!showDataPoints ? 'text-gray-300' : 'text-gray-500 hover:text-brand-600 hover:bg-brand-50'}`}
          >
            <LuSettings className="w-5 h-5" />
            <span className="absolute right-14 top-1/2 -translate-y-1/2 bg-white/95 backdrop-blur-md text-gray-800 text-sm font-medium px-3 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap pointer-events-none z-50 border border-gray-200 shadow-xl">
              切換資料點
            </span>
          </button>
        </div>

        {/* Emergency Button */}
        <button
          onClick={handleOpenEmergencyModal}
          className="group relative bg-red-500 text-white p-3 rounded-xl shadow-lg shadow-red-200 hover:bg-red-600 transition-colors flex items-center justify-center"
        >
          <LuPlus className="w-5 h-5" />
          <span className="absolute right-14 top-1/2 -translate-y-1/2 bg-white/95 backdrop-blur-md text-gray-800 text-sm font-medium px-3 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap pointer-events-none z-50 border border-gray-200 shadow-xl">
            新增緊急病患
          </span>
        </button>
      </div>

      {/* Emergency Modal */}
      {showEmergencyModal && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-red-50">
              <h3 className="text-lg font-bold text-red-800 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                Add Emergency Patient
              </h3>
              <button
                onClick={() => setShowEmergencyModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleManualEmergencySubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  name="name"
                  required
                  value={emergencyForm.name}
                  onChange={handleEmergencyChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                  placeholder="e.g. Critical Patient A"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                <input
                  type="text"
                  name="address"
                  value={emergencyForm.address}
                  onChange={handleEmergencyChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                  placeholder="Location description..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    name="lat"
                    required
                    value={emergencyForm.lat}
                    onChange={handleEmergencyChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    name="lon"
                    required
                    value={emergencyForm.lon}
                    onChange={handleEmergencyChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                  />
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowEmergencyModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingEmergency}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium shadow-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {submittingEmergency ? 'Dispatching...' : 'Dispatch Ambulance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bottom Panel (Overlay) */}
      <BottomPanel
        vrpState={vrpState}
        trafficModel={trafficModel}
        setTrafficModel={setTrafficModel}
        useApi={useApi}
        setUseApi={setUseApi}
        onRebuildRoutes={handleRebuildRoutes}
        rebuildLoading={rebuildLoading}
        onReset={handleReset}
      />

      <MapContainer
        ref={mapRef}
        center={mapCenter}
        zoom={13}
        style={{ height: "100%", width: "100%", zIndex: 0 }}
        scrollWheelZoom={true}
        zoomControl={false} // Hide default zoom control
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
        {displayedPatients.map((p) => {
          const [lat, lon] = p.location;
          const emergency = p.emergency || 'normal';
          const color = emergency === 'normal' ? 'green' : (emergency === 'urgent' ? 'gold' : 'red');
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
        {carPositions.map((pos, ci) => {
          // Always show all cars regardless of filter
          if (!pos || pos.length !== 2) return null;
          return (
            <Marker key={`car-${ci}`} position={pos} icon={ambulanceIcon}>
              <Popup>
                <div><strong>🚑 Car {ci}</strong></div>
                <div>Position: [{pos[0].toFixed(4)}, {pos[1].toFixed(4)}]</div>
              </Popup>
            </Marker>
          );
        })}

        {/* Dummy data overlay (tetap bisa dipakai) */}
        {showDataPoints && dataPoints.map(point => (
          <CircleMarker
            key={point.name}
            center={point.pos}
            radius={15}
            pathOptions={{ color: '#3388ff', fillColor: '#3388ff', fillOpacity: 0.3 }}
          >
            <Popup><b>{point.name}</b><br />數值: {point.val}</Popup>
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
