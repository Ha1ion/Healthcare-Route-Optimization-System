import React, { useState, useEffect } from 'react';
import * as api from '../services/api.js';

import { LuUserPlus, LuTrash2 } from 'react-icons/lu';

const PatientManagement = () => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    status: 'Normal',
    lat: '',
    lon: ''
  });
  const [submitLoading, setSubmitLoading] = useState(false);

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      setLoading(true);
      const response = await api.getPatients();
      setPatients(response.data);
      setError(null);
    } catch (err) {
      setError('無法載入病患資料。請確認後端是否已啟動？');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitLoading(true);
    try {
      // 1. Create Patient
      let payload = {
        name: formData.name,
        address: formData.address,
        status: formData.status,
        lat: parseFloat(formData.lat),
        lon: parseFloat(formData.lon)
      };

      await api.createPatient(payload);

      // 2. Refresh List
      await fetchPatients();

      // 3. Auto-sync to Route Engine (Optional but requested)
      // Fetch fresh list including new patient
      const freshList = await api.getPatients();
      if (freshList.data) {
        // Sync to VRP
        const patientInputs = freshList.data.map(p => ({
          id: p.id,
          lat: p.lat,
          lon: p.lon,
          emergency: (p.status || 'normal').toLowerCase(),
          name: p.name
        }));

        // Use default values for cars and traffic
        await api.vrpSetPatientsAndBuildRoutes({
          patients: patientInputs,
          num_cars: 6,
          use_api: true, // simplified
          traffic_model: 'best_guess'
        });
      }

      setShowModal(false);
      setFormData({ name: '', address: '', status: 'Normal', lat: '', lon: '' });
      alert('病患新增成功！已自動同步至 Route Engine。');

    } catch (err) {
      console.error(err);
      alert('新增失敗: ' + (err.response?.data?.error || err.message));
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('確定要刪除這位病患嗎？此動作無法復原。')) return;

    try {
      await api.deletePatient(id);

      // Auto-sync after delete
      await fetchPatients();

      const freshList = await api.getPatients();
      if (freshList.data) {
        const patientInputs = freshList.data.map(p => ({
          id: p.id,
          lat: p.lat,
          lon: p.lon,
          emergency: (p.status || 'normal').toLowerCase(),
          name: p.name
        }));

        await api.vrpSetPatientsAndBuildRoutes({
          patients: patientInputs,
          num_cars: 6,
          use_api: true,
          traffic_model: 'best_guess'
        });
      }
      alert('刪除成功！');
    } catch (err) {
      console.error(err);
      alert('刪除失敗');
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto relative">

      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Patient Management</h1>
          <p className="text-gray-500 mt-1">病患列表</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-brand-600 text-white px-4 py-2 rounded-lg hover:bg-brand-700 transition-colors shadow-sm"
        >
          <LuUserPlus className="w-5 h-5" />
          <span>新增病患</span>
        </button>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="text-lg font-bold text-gray-800">Add New Patient</h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
                  placeholder="e.g. John Doe"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
                  placeholder="City, District..."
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
                    value={formData.lat}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
                    placeholder="24.1234"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    name="lon"
                    required
                    value={formData.lon}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
                    placeholder="120.5678"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none cursor-pointer bg-white"
                >
                  <option value="Normal">Normal (Green)</option>
                  <option value="Urgent">Urgent (Yellow)</option>
                  <option value="Critical">Critical (Red)</option>
                </select>
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitLoading}
                  className="flex-1 px-4 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700 font-medium shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitLoading ? 'Saving...' : 'Save Patient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading && (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {patients.map(patient => (
                <tr key={patient.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 text-sm text-gray-900 font-medium">{patient.id}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{patient.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600 font-mono">
                    {patient.lat && patient.lon ?
                      `[${patient.lon}, ${patient.lat}]` :
                      'N/A'
                    }
                    {patient.address && (
                      <div className="text-xs text-gray-400 mt-0.5">{patient.address}</div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${patient.status === 'Critical' ? 'bg-red-100 text-red-800' :
                      patient.status === 'Urgent' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                      {patient.status || 'Normal'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => handleDelete(patient.id)}
                      className="text-red-400 hover:text-red-700 p-2 rounded-full hover:bg-red-50 transition-colors"
                      title="刪除"
                    >
                      <LuTrash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default PatientManagement;