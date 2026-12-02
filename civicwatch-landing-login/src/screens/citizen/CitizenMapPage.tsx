import { useEffect, useState } from 'react';
import API from '../../services/api';
import type { Complaint } from '../../types';
import { CivicMap } from '../../components/CivicMap';
import { Navbar } from '../../components/Navbar';
import toast from 'react-hot-toast';

export function CitizenMapPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMapComplaints = async () => {
      try {
        const res = await API.get('/complaints/map');
        setComplaints(res.data);
      } catch {
        toast.error('Failed to load city map complaints');
      } finally {
        setLoading(false);
      }
    };

    void fetchMapComplaints();
  }, []);

  return (
    <div className="min-h-screen flex flex-col selection:bg-[#C47A32]/20" style={{ background: '#F4F3EF' }}>
      <Navbar />

      <main className="main-content flex-1 max-w-6xl mx-auto w-full px-6 py-10">
        <div className="mb-8">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#C47A32] mb-1">
            Citizen Portal
          </div>
          <h1 className="text-3xl font-black text-[#12345B] tracking-tight font-display">
            Civic Issues Map
          </h1>
          <p className="text-xs text-[#66727A] mt-1">
            Explore reported civic issues across Bengaluru.
          </p>
        </div>

        {loading ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-[#D5D7D4]">
            <div className="w-8 h-8 border-2 border-[#12345B] border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <div className="text-xs text-[#8E9BAA] font-mono">Loading map complaints...</div>
          </div>
        ) : (
          <CivicMap
            complaints={complaints}
            height="min(70vh, 640px)"
            showLegend
            title="City-Wide Civic Issues"
            subtitle="Filter by status and select a marker to view complaint details."
          />
        )}
      </main>
    </div>
  );
}
