import React, { useState, useEffect } from 'react';
import {
  vrpGetState,
  vrpRebuildRoutes,
} from '../services/api'; // pastikan fungsi2 ini sudah ada di api.js
import { LuSquareCheck, LuSquare } from 'react-icons/lu';

const RoutePlanner = () => {
  const [vrpState, setVrpState] = useState(null);
  const [loadingRoutes, setLoadingRoutes] = useState(false);
  const [useTraffic, setUseTraffic] = useState(true);
  const [trafficModel, setTrafficModel] = useState('best_guess');
  const [error, setError] = useState(null);

  const [numCars, setNumCars] = useState(6);

  // Load VRP state once on mount, and allow manual refresh
  const fetchState = async () => {
    try {
      const resp = await vrpGetState();
      setVrpState(resp.data);
    } catch (err) {
      console.error('Failed to fetch VRP state:', err);
      setError('Failed to fetch VRP state');
    }
  };

  useEffect(() => {
    // initial load
    fetchState();

    // set up polling each second
    const id = setInterval(() => {
      fetchState();
    }, 1000); // 1000 ms = 1 s

    // cleanup ketika component unmount
    return () => clearInterval(id);
  }, []);


  const handleGenerateRoutes = async () => {
    setLoadingRoutes(true);
    setError(null);
    try {
      await vrpRebuildRoutes(numCars, (vrpState?.patients || []).length, useTraffic, trafficModel);
      await fetchState();
    } catch (err) {
      console.error('Failed to rebuild routes:', err);
      setError('Failed to generate routes. Please check the backend logs.');
    } finally {
      setLoadingRoutes(false);
    }
  };

  // Helper: build per-car overview
  const buildCarOverview = () => {
    if (!vrpState || !vrpState.routes) return [];

    const routes = vrpState.routes || [];
    const patients = vrpState.patients || [];
    const simTime = vrpState.sim_time || 0;

    const servedRaw = vrpState.served_nodes || [];
    const etasRaw = vrpState.etas || {};

    const overview = [];

    routes.forEach((route, ci) => {
      // served set for this car
      const servedForCar = new Set(
        Array.isArray(servedRaw[ci]) ? servedRaw[ci] : []
      );

      // etas for this car
      let etasForCar = [];
      if (Array.isArray(etasRaw)) {
        etasForCar = etasRaw[ci] || [];
      } else if (typeof etasRaw === 'object' && etasRaw !== null) {
        etasForCar = etasRaw[ci] || etasRaw[String(ci)] || [];
      }

      const etaMap = new Map();
      etasForCar.forEach((e) => {
        const pid = e.patient_id ?? e.patientId;
        etaMap.set(pid, e.eta);
      });

      // Build patient sequence for this car (skip depot = 0)
      const patientNodes = (route || []).filter((n) => n !== 0);
      const patientEntries = patientNodes.map((node) => {
        const patientIndex = node - 1; // because node index 1..N
        const p = patients[patientIndex];

        let status = 'Planned';
        if (servedForCar.has(node)) {
          status = 'Completed';
        }

        const eta = etaMap.get(node);
        let minutes = null;
        if (typeof eta === 'number') {
          const diffSec = eta - simTime;
          const diffMin = Math.round(diffSec / 60);
          minutes = diffMin < 0 ? 0 : diffMin;
        }

        return {
          node,
          patientIndex,
          emergency: p?.emergency || 'normal',
          status,
          etaMinutes: minutes,
        };
      });

      const remaining = patientEntries.filter((e) => e.status !== 'Completed');

      const isIdle = patientEntries.length === 0 || remaining.length === 0;

      overview.push({
        carIndex: ci,
        isIdle,
        patients: patientEntries,
      });
    });

    return overview;
  };

  const carOverview = buildCarOverview();

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        Route Planner & ETA Overview
      </h1>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-800 mb-3">
          Car Assignments & ETA
        </h3>
        <p className="text-gray-500 text-sm mb-4">
          For each car, you can see the ordered patient list, how many minutes until the car reaches each patient,
          and which visits are already completed. Idle cars are explicitly marked.
        </p>

        {!vrpState || !vrpState.routes ? (
          <div className="text-sm text-gray-500">
            No routes available yet. Please generate routes first.
          </div>
        ) : carOverview.length === 0 ? (
          <div className="text-sm text-gray-500">
            No cars found in the current state.
          </div>
        ) : (
          <div className="space-y-4">
            {carOverview.map((car) => (
              <div
                key={car.carIndex}
                className="border border-gray-200 rounded-lg p-4"
              >
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-gray-800">
                    Car {car.carIndex}
                  </h4>
                  {car.isIdle ? (
                    <span className="text-xs font-medium text-gray-500 px-2 py-1 rounded-full bg-gray-100">
                      Idle / No remaining patients
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-blue-700 px-2 py-1 rounded-full bg-blue-50">
                      Active
                    </span>
                  )}
                </div>

                {car.patients.length === 0 ? (
                  <div className="text-sm text-gray-500">
                    This car has no assigned patients.
                  </div>
                ) : (
                  <table className="w-full text-xs border-t border-gray-100">
                    <thead>
                      <tr className="text-gray-500 text-left">
                        <th className="py-2 pr-2">Order</th>
                        <th className="py-2 pr-2">Patient ID</th>
                        <th className="py-2 pr-2">Emergency</th>
                        <th className="py-2 pr-2">Status</th>
                        <th className="py-2 pr-2">ETA (min)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {car.patients.map((p, idx) => (
                        <tr key={`${car.carIndex}-${p.node}`} className="border-t border-gray-50">
                          <td className="py-1 pr-2">{idx + 1}</td>
                          <td className="py-1 pr-2">#{p.patientIndex}</td>
                          <td className="py-1 pr-2">
                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${p.emergency === 'critical' ? 'bg-red-100 text-red-800' :
                                p.emergency === 'urgent' ? 'bg-yellow-100 text-yellow-800' :
                                  'bg-green-100 text-green-800'
                              }`}>
                              {p.emergency}
                            </span>
                          </td>
                          <td className="py-1 pr-2">
                            {p.status === 'Completed' ? (
                              <span className="text-green-700 bg-green-50 px-2 py-0.5 rounded-full text-[11px]">
                                Completed
                              </span>
                            ) : (
                              <span className="text-orange-700 bg-orange-50 px-2 py-0.5 rounded-full text-[11px]">
                                Pending
                              </span>
                            )}
                          </td>
                          <td className="py-1 pr-2">
                            {p.status === 'Completed'
                              ? '—'
                              : p.etaMinutes != null
                                ? `${p.etaMinutes} min`
                                : 'N/A'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RoutePlanner;
