import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API from '../../services/api';
import type { Complaint } from '../../types';
import { Navbar } from '../../components/Navbar';
import toast from 'react-hot-toast';

const statusOptions = [
  { value: 'all', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'in progress', label: 'In progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
  { value: 'reopened', label: 'Reopened' }
];

export function CitizenDashboard() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'priority'>('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 4;
  const navigate = useNavigate();

  useEffect(() => {
    fetchComplaints();
  }, []);

  const fetchComplaints = async () => {
    try {
      setLoading(true);
      const res = await API.get('/complaints');
      setComplaints(res.data);
    } catch (err: any) {
      toast.error('Failed to load complaints');
    } finally {
      setLoading(false);
    }
  };

  const filteredComplaints = complaints
    .filter(c => {
      const matchesFilter = filter === 'all' || c.status.toLowerCase() === filter.toLowerCase();
      const matchesSearch = c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            c.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            c.complaintId.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesFilter && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === 'priority') {
        const priorityOrder: Record<string, number> = { High: 3, Medium: 2, Low: 1 };
        return (priorityOrder[b.priority] || 0) - (priorityOrder[a.priority] || 0);
      }
      return 0;
    });

  useEffect(() => {
    setCurrentPage(1);
  }, [filter, searchTerm, sortBy]);

  const totalPages = Math.ceil(filteredComplaints.length / ITEMS_PER_PAGE) || 1;
  const paginatedComplaints = filteredComplaints.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'Pending': return 'badge-reported';
      case 'Assigned': return 'badge-assigned';
      case 'In Progress': return 'badge-inprogress';
      case 'Resolved': return 'badge-resolved';
      case 'Closed': return 'badge-closed';
      case 'Reopened': return 'badge-escalated';
      default: return 'badge-reported';
    }
  };

  const getPriorityBadgeClass = (priority: string) => {
    switch (priority) {
      case 'High': return 'badge-high';
      case 'Medium': return 'badge-medium';
      case 'Low': return 'badge-low';
      default: return 'badge-medium';
    }
  };

  return (
    <div className="min-h-screen flex flex-col selection:bg-[#C47A32]/20" style={{ background: '#F4F3EF' }}>
      <Navbar />

      <main className="main-content flex-1 max-w-6xl mx-auto w-full px-6 py-10">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#C47A32] mb-1">
              Citizen Portal
            </div>
            <h1 className="text-3xl font-black text-[#12345B] tracking-tight font-display">
              My Civic Complaints
            </h1>
            <p className="text-xs text-[#66727A] mt-1">
              Track real-time progress, officer notes, and verify resolutions before ticket closure
            </p>
          </div>
          <Link
            to="/report"
            className="btn btn-saffron glow-saffron px-5 py-2.5 text-xs font-bold rounded-xl shadow-sm self-start sm:self-auto flex items-center gap-2 cursor-pointer"
            style={{ textDecoration: 'none' }}
          >
            <span>+</span> Report New Issue
          </Link>
        </div>

        {/* ── Complaint Filters ───────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-[#D5D7D4] p-4 mb-6 grid grid-cols-1 md:grid-cols-[190px_minmax(0,1fr)_220px] gap-3 shadow-xs">
          <div>
            <label htmlFor="complaint-status-filter" className="block text-[11px] font-bold text-[#8E9BAA] uppercase tracking-wider mb-1.5">
              Status
            </label>
            <select
              id="complaint-status-filter"
              value={filter}
              onChange={e => setFilter(e.target.value)}
              className="w-full h-10 px-3 text-sm font-semibold rounded-lg border border-[#D5D7D4] bg-white text-[#12345B] outline-none cursor-pointer focus:border-[#12345B]"
            >
              {statusOptions.map(option => {
                const count = option.value === 'all'
                  ? complaints.length
                  : complaints.filter(c => c.status.toLowerCase() === option.value).length;

                return (
                  <option key={option.value} value={option.value}>
                    {option.label} ({count})
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label htmlFor="complaint-search" className="block text-[11px] font-bold text-[#8E9BAA] uppercase tracking-wider mb-1.5">
              Search
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-[#8E9BAA] text-sm">🔍</span>
              <input
                id="complaint-search"
                type="text"
                placeholder="Search complaint ID, title, or area..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full h-10 pl-10 pr-10 text-sm rounded-lg border border-[#D5D7D4] focus:border-[#12345B] focus:ring-1 focus:ring-[#12345B] outline-none bg-white"
              />
              {searchTerm && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-2.5 text-sm text-[#8E9BAA] hover:text-[#12345B]"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="complaint-sort" className="block text-[11px] font-bold text-[#8E9BAA] uppercase tracking-wider mb-1.5">
              Sort by
            </label>
            <select
              id="complaint-sort"
              value={sortBy}
              onChange={e => setSortBy(e.target.value as 'newest' | 'oldest' | 'priority')}
              className="w-full h-10 px-3 text-sm font-semibold rounded-lg border border-[#D5D7D4] bg-white text-[#12345B] outline-none cursor-pointer focus:border-[#12345B]"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="priority">High priority first</option>
            </select>
          </div>
        </div>

        {/* ── Complaint Cards List ─────────────────────────────────────── */}
        {loading ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-[#D5D7D4]">
            <div className="w-8 h-8 border-2 border-[#12345B] border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <div className="text-xs text-[#8E9BAA] font-mono">Fetching complaints from MongoDB Atlas...</div>
          </div>
        ) : filteredComplaints.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#D5D7D4] text-center py-16 px-6">
            <div className="w-12 h-12 rounded-2xl bg-[#F6F5F1] text-2xl flex items-center justify-center mx-auto mb-3">
              📝
            </div>
            <h3 className="text-base font-bold text-[#12345B] mb-1">
              {filter === 'all' ? 'No complaints reported yet' : `No complaints found with status "${filter}"`}
            </h3>
            <p className="text-xs text-[#66727A] max-w-sm mx-auto mb-6">
              Spot a pothole, broken streetlight, or garbage heap? Report it in 60 seconds with photos.
            </p>
            {filter === 'all' && (
              <Link to="/report" className="btn btn-saffron glow-saffron px-5 py-2 text-xs font-bold rounded-xl" style={{ textDecoration: 'none' }}>
                Report Your First Issue
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {paginatedComplaints.map(complaint => (
                <div
                  key={complaint._id}
                  onClick={() => navigate(`/complaint/${complaint._id}`)}
                  className="bg-white rounded-2xl border border-[#D5D7D4] p-5 hover:border-[#12345B] hover:shadow-md transition-all cursor-pointer group flex flex-col"
                >
                  {/* Header Row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="complaint-id text-xs font-bold">{complaint.complaintId}</span>
                      <span className={`badge ${getStatusBadgeClass(complaint.status)} text-[10px]`}>
                        {complaint.status}
                      </span>
                      <span className={`badge ${getPriorityBadgeClass(complaint.priority)} text-[10px]`}>
                        {complaint.priority}
                      </span>
                      {complaint.status === 'Resolved' && (
                        <span className="badge badge-resolved text-[10px] animate-pulse">
                          Action Required: Verify Resolution
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#8E9BAA] font-mono">
                      Reported {new Date(complaint.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>
                  </div>

                  <h3 className="text-lg font-bold text-[#12345B] group-hover:text-[#C47A32] transition-colors mb-2">
                    {complaint.title}
                  </h3>

                  <p className="text-xs text-[#66727A] line-clamp-2 leading-relaxed mb-4">
                    {complaint.description}
                  </p>

                  <div className="p-3 rounded-xl bg-[#F6F5F1] border-l-4 border-[#12345B] text-xs flex items-start gap-2 mb-4">
                    <span className="font-bold text-[#12345B] shrink-0 text-[11px] uppercase tracking-wide">
                      Status Reason:
                    </span>
                    <span className="text-[#17212B]">{complaint.statusExplanation}</span>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between pt-3 border-t border-[#E7E6E1] text-xs text-[#66727A] gap-2">
                    <div className="flex flex-col gap-1 text-[11px]">
                      <span>📍 {complaint.location}</span>
                      <span>📂 {typeof complaint.category === 'object' ? complaint.category.name : 'General'}</span>
                      {complaint.assignedOfficer && (
                        <span>👨‍💼 Officer {complaint.assignedOfficer.name}</span>
                      )}
                    </div>
                    <span className="text-xs font-bold text-[#12345B] group-hover:text-[#C47A32] flex items-center gap-1 transition-colors">
                      View details →
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-5 text-xs text-[#66727A]">
              <span>
                Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
                {Math.min(currentPage * ITEMS_PER_PAGE, filteredComplaints.length)} of {filteredComplaints.length} complaints
              </span>
              {totalPages > 1 && (
                <nav aria-label="Complaint list pagination" className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
                      disabled={currentPage === 1}
                      className="btn btn-outline btn-sm text-xs rounded-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))}
                      disabled={currentPage === totalPages}
                      className="btn btn-outline btn-sm text-xs rounded-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                  <span>Page {currentPage} of {totalPages}</span>
                </nav>
              )}
            </div>
          </>
        )}

      </main>
    </div>
  );
}
