import React from 'react';
import { LuActivity, LuCar, LuUsers, LuBell, LuRefreshCw, LuSettings2 } from 'react-icons/lu';

const BottomPanel = ({
    vrpState,
    trafficModel,
    setTrafficModel,
    useApi,
    setUseApi,
    onRebuildRoutes,
    rebuildLoading,
    onReset
}) => {

    const patients = vrpState?.patients || [];
    const cars = vrpState?.car_positions || [];
    const activeCars = cars.length;
    const pendingPatients = patients.length;

    // Calculate average ETA from vrpState
    let avgEta = "N/A";
    if (vrpState?.etas && vrpState?.sim_time) {
        let totalEtas = [];
        Object.values(vrpState.etas).forEach(carEtas => {
            carEtas.forEach(stop => {
                if (stop.eta) {
                    const etaDiff = stop.eta - vrpState.sim_time;
                    totalEtas.push(etaDiff);
                }
            });
        });

        if (totalEtas.length > 0) {
            const avgSeconds = totalEtas.reduce((a, b) => a + b, 0) / totalEtas.length;
            const avgMinutes = Math.round(avgSeconds / 60);

            // Show "Completed" if time is negative or zero
            if (avgMinutes <= 0) {
                avgEta = "Completed";
            } else {
                avgEta = `${avgMinutes} min`;
            }
        }
    }

    return (
        <div className="absolute bottom-6 left-6 right-6 z-[400]">
            <div className="bg-white/90 backdrop-blur-md border border-white/20 shadow-2xl rounded-3xl p-1 flex items-center justify-between gap-4">

                {/* Left: Key Stats */}
                <div className="flex items-center gap-2 pl-4 pr-8 border-r border-gray-200/50 py-2">
                    <div className="flex flex-col">
                        <span className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold">Active Units</span>
                        <div className="flex items-center gap-2">
                            <LuCar className="text-brand-600 w-5 h-5" />
                            <span className="text-2xl font-bold text-gray-800">{activeCars}</span>
                        </div>
                    </div>

                    <div className="w-px h-8 bg-gray-200 mx-4"></div>

                    <div className="flex flex-col">
                        <span className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold">Pending Requests</span>
                        <div className="flex items-center gap-2">
                            <LuUsers className="text-orange-500 w-5 h-5" />
                            <span className="text-2xl font-bold text-gray-800">{pendingPatients}</span>
                        </div>
                    </div>

                    <div className="w-px h-8 bg-gray-200 mx-4"></div>

                    <div className="flex flex-col">
                        <span className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold">Avg Response</span>
                        <div className="flex items-center gap-2">
                            <LuActivity className="text-green-500 w-5 h-5" />
                            <span className="text-2xl font-bold text-gray-800">{avgEta}</span>
                        </div>
                    </div>
                </div>

                {/* Middle: Traffic & VRP Controls */}
                <div className="flex-1 flex items-center justify-center gap-6">
                    <div className="flex items-center gap-3 bg-gray-50/50 px-4 py-2 rounded-xl border border-gray-100">
                        <div className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={useApi}
                                onChange={(e) => setUseApi(e.target.checked)}
                                className="w-4 h-4 text-brand-600 rounded border-gray-300 focus:ring-brand-500"
                                id="useApi"
                            />
                            <label htmlFor="useApi" className="text-sm font-medium text-gray-600 cursor-pointer select-none">
                                Google Traffic
                            </label>
                        </div>

                        <div className="h-4 w-px bg-gray-300"></div>

                        <select
                            value={trafficModel}
                            onChange={(e) => setTrafficModel(e.target.value)}
                            className="bg-transparent text-sm font-medium text-gray-700 outline-none cursor-pointer"
                        >
                            <option value="best_guess">Best Guess</option>
                            <option value="pessimistic">Pessimistic</option>
                            <option value="optimistic">Optimistic</option>
                        </select>
                    </div>

                    <button
                        onClick={onRebuildRoutes}
                        disabled={rebuildLoading}
                        className={`
              flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all shadow-lg shadow-brand-200/50
              ${rebuildLoading
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                : 'bg-brand-600 text-white hover:bg-brand-700 hover:scale-105 active:scale-95'
                            }
            `}
                    >
                        <LuRefreshCw className={`w-4 h-4 ${rebuildLoading ? 'animate-spin' : ''}`} />
                        {rebuildLoading ? 'Optimizing...' : 'Rebuild Routes'}
                    </button>

                    <button
                        onClick={onReset}
                        disabled={rebuildLoading}
                        className={`
              flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all shadow-lg shadow-red-200/50
              ${rebuildLoading
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                : 'bg-red-500 text-white hover:bg-red-600 hover:scale-105 active:scale-95'
                            }
            `}
                    >
                        Reset
                    </button>
                </div>

                {/* Right: Notifications / Status */}
                <div className="pr-4 pl-8 border-l border-gray-200/50 py-2 flex items-center gap-4">
                    <div className="flex flex-col items-end">
                        <span className="text-xs font-bold text-gray-800">System Online</span>
                        <span className="text-[10px] text-green-600 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                            Connected to VRP
                        </span>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors cursor-pointer">
                        <LuBell className="w-5 h-5" />
                    </div>
                </div>

            </div>
        </div>
    );
};

export default BottomPanel;
