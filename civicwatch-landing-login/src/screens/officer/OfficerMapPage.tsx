import { useEffect, useState } from 'react';
import API from '../../services/api';
import type { Complaint } from '../../types';
import { CivicMap } from '../../components/CivicMap';
import { Navbar } from '../../components/Navbar';
import toast from 'react-hot-toast';

export function OfficerMapPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMapComplaints = async () => {
      try {
        const res = await API.get('/complaints/map');
        setComplaints(res.data);
      } catch {
        toast.error('Failed to load assigned complaints map');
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
            Field Operations Portal
          </div>
          <h1 className="text-3xl font-black text-[#12345B] tracking-tight font-display">
            Assigned Complaints Map
          </h1>
          <p className="text-xs text-[#66727A] mt-1">
            View the locations of civic complaints assigned to you.
          </p>
        </div>

        {loading ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-[#D5D7D4]">
            <div className="w-8 h-8 border-2 border-[#12345B] border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <div className="text-xs text-[#8E9BAA] font-mono">Loading assigned complaints map...</div>
          </div>
        ) : (
          <CivicMap
            complaints={complaints}
            height="min(70vh, 640px)"
            showLegend
            title="Your Assigned Complaints"
            subtitle="Select a marker to review complaint details and location."
          />
        )}
      </main>
    </div>
  );
}
