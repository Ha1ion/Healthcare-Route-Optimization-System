import React, { useState, useRef } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, Tooltip, useMapEvents, Marker } from 'react-leaflet';
// 【修正】我們把 LuCrosshairs 改成 LuCrosshair (單數)
import { LuSearch, LuClock, LuMap, LuLayers, LuCrosshair, LuSettings } from 'react-icons/lu';
import './MapQuery.css';
import { Icon } from 'leaflet';
import markerIconPng from 'leaflet/dist/images/marker-icon.png';

// 地圖圖磚 (Tile Layers) 的 URL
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

// 修正 Leaflet 的 Marker 圖示
const userIcon = new Icon({
  iconUrl: markerIconPng,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

// 範例資料點 (台中市)
const dataPoints = [
  { pos: [24.163, 120.643], val: 320, name: "台中市 - 西屯區" },
  { pos: [24.137, 120.643], val: 500, name: "台中市 - 南屯區" },
  { pos: [24.183, 120.693], val: 120, name: "台中市 - 北屯區" },
  { pos: [24.147, 120.673], val: 80, name: "台中市 - 中區" },
  { pos: [24.120, 120.670], val: 154, name: "國立中興大學" },
];

// 地圖點擊元件
const MapClickHandler = ({ onMapClick }) => {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng);
    },
  });
  return null;
};

// 主要的地圖頁面元件
const MapPage = () => {
  const mapCenter = [24.155, 120.67];
  const mapRef = useRef(null); 

  // --- State (狀態) 管理 ---
  const [queryLocation, setQueryLocation] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [showDataPoints, setShowDataPoints] = useState(true);
  const [currentLayer, setCurrentLayer] = useState('standard');

  // --- 查詢框 (FR1.1) ---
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

  // --- 地圖控制按鈕的功能 ---

  // 功能 1：切換地圖風格 (🗺️)
  const handleToggleLayer = () => {
    const nextLayer = currentLayer === 'standard' ? 'toner' : 'standard';
    setCurrentLayer(nextLayer);
  };

  // 功能 2：定位使用者 (📍)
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

  // 功能 3：切換資料點 (⚙️)
  const handleToggleDataPoints = () => {
    setShowDataPoints(!showDataPoints);
  };


  return (
    <div className="map-page-container">

      {/* 查詢框 (不變) */}
      <div className="map-query-box">
        <h4>空間查詢 (FR1.1)</h4>
        <p>請先在地圖上點擊一個位置，然後輸入時間並查詢。</p>
        <div className="input-group">
          <LuClock />
          <input type="time" defaultValue="15:00" />
        </div>
        <div className="input-group">
          <LuMap />
          <input 
            type="text" 
            placeholder="點擊地圖以選擇位置" 
            readOnly 
            value={queryLocation ? `${queryLocation.lat.toFixed(4)}, ${queryLocation.lng.toFixed(4)}` : ''} 
          />
        </div>
        <button className="btn-primary" onClick={handleQuery}>
          <LuSearch /> 查詢負責車輛
        </button>
      </div>

      {/* 右上角的地圖控制 (已更新) */}
      <div className="map-controls">
        <button onClick={handleToggleLayer} title="切換地圖風格">
          <LuLayers />
        </button>
        <button onClick={handleLocateUser} title="定位到我的位置">
          {/* 【修正】這裡也同步修改 */}
          <LuCrosshair />
        </button>
        <button onClick={handleToggleDataPoints} title="切換資料點" 
                className={!showDataPoints ? 'controls-disabled' : ''}>
          <LuSettings />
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
        
        {queryLocation && (
          <CircleMarker center={queryLocation} radius={8} pathOptions={{ color: 'red' }}>
            <Popup>查詢地點</Popup>
          </CircleMarker>
        )}

        {showDataPoints && dataPoints.map(point => (
          <CircleMarker
            key={point.name}
            center={point.pos}
            radius={15} 
            pathOptions={{ color: '#3388ff', fillColor: '#3388ff', fillOpacity: 0.8 }}
          >
            <Popup><b>{point.name}</b><br />數值: {point.val}</Popup>
            <Tooltip permanent direction="center" className="map-label">
              <div>{point.val}</div>
            </Tooltip>
          </CircleMarker>
        ))}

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