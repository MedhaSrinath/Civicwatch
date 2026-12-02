import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../services/api';
import type { Complaint } from '../../types';
import { Navbar } from '../../components/Navbar';
import toast from 'react-hot-toast';

const statusOptions = [
  { value: 'all', label: 'All statuses' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'in progress', label: 'In progress' },
  { value: 'reopened', label: 'Reopened' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' }
];

export function OfficerDashboard() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'priority'>('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const navigate = useNavigate();

  // Status update modal state
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [newStatus, setNewStatus] = useState<'In Progress' | 'Resolved'>('In Progress');
  const [remarks, setRemarks] = useState('');
  const [resolutionPhoto, setResolutionPhoto] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchAssignedComplaints();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [filter, searchTerm, sortBy]);

  const fetchAssignedComplaints = async () => {
    try {
      setLoading(true);
      const res = await API.get('/complaints');
      setComplaints(res.data);
    } catch (err) {
      toast.error('Failed to load assigned complaints');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint) return;

    if (newStatus === 'Resolved' && !remarks.trim()) {
      toast.error('Please provide resolution remarks explaining the work done');
      return;
    }

    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append('status', newStatus);
      formData.append('remarks', remarks);
      if (resolutionPhoto) {
        formData.append('resolutionPhoto', resolutionPhoto);
      }

      await API.put(`/complaints/${selectedComplaint._id}/status`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      toast.success(`Complaint updated to ${newStatus}`);
      setSelectedComplaint(null);
      setRemarks('');
      setResolutionPhoto(null);
      fetchAssignedComplaints();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to update complaint status');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredComplaints = complaints
    .filter(complaint => {
      const matchesStatus = filter === 'all' || complaint.status.toLowerCase() === filter;
      const search = searchTerm.trim().toLowerCase();
      const matchesSearch = !search || [
        complaint.complaintId,
        complaint.title,
        complaint.location,
        complaint.citizen?.name
      ].some(value => value?.toLowerCase().includes(search));
      return matchesStatus && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === 'priority') {
        const priorityOrder: Record<string, number> = { High: 3, Medium: 2, Low: 1 };
        return (priorityOrder[b.priority] || 0) - (priorityOrder[a.priority] || 0);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  const complaintsPerPage = 4;
  const totalPages = Math.ceil(filteredComplaints.length / complaintsPerPage);
  const paginatedComplaints = filteredComplaints.slice(
    (currentPage - 1) * complaintsPerPage,
    currentPage * complaintsPerPage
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
              Field Operations Portal
            </div>
            <h1 className="text-3xl font-black text-[#12345B] tracking-tight font-display">
              Officer Work Queue
            </h1>
            <p className="text-xs text-[#66727A] mt-1">
              Review assigned civic complaints, update progress notes, and upload photo proof before resolving
            </p>
          </div>
        </div>

        {/* ── Complaint Filters ───────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-[#D5D7D4] p-4 mb-6 grid grid-cols-1 md:grid-cols-[190px_minmax(0,1fr)_220px] gap-3 shadow-xs">
          <div>
            <label htmlFor="officer-status-filter" className="block text-[11px] font-bold text-[#8E9BAA] uppercase tracking-wider mb-1.5">
              Status
            </label>
            <select
              id="officer-status-filter"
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
            <label htmlFor="officer-complaint-search" className="block text-[11px] font-bold text-[#8E9BAA] uppercase tracking-wider mb-1.5">
              Search
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-[#8E9BAA] text-sm">🔍</span>
              <input
                id="officer-complaint-search"
                type="text"
                placeholder="Search complaint ID, title, area, or citizen..."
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
            <label htmlFor="officer-complaint-sort" className="block text-[11px] font-bold text-[#8E9BAA] uppercase tracking-wider mb-1.5">
              Sort by
            </label>
            <select
              id="officer-complaint-sort"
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
            <div className="text-xs text-[#8E9BAA] font-mono">Loading assigned complaints...</div>
          </div>
        ) : filteredComplaints.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#D5D7D4] text-center py-16 px-6">
            <div className="w-12 h-12 rounded-2xl bg-[#F6F5F1] text-2xl flex items-center justify-center mx-auto mb-3">
              🎉
            </div>
            <h3 className="text-base font-bold text-[#12345B] mb-1">Queue is clear!</h3>
            <p className="text-xs text-[#66727A]">
              {filter === 'all'
                ? 'No complaints currently assigned to you.'
                : `No complaints found with status "${filter}".`}
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {paginatedComplaints.map(complaint => (
                <div
                  key={complaint._id}
                  className="bg-white rounded-2xl border border-[#D5D7D4] p-5 hover:border-[#12345B] hover:shadow-md shadow-xs transition-all flex flex-col"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="complaint-id text-xs font-bold">{complaint.complaintId}</span>
                      <span className={`badge ${getStatusBadgeClass(complaint.status)} text-[10px]`}>
                        {complaint.status}
                      </span>
                      <span className={`badge ${getPriorityBadgeClass(complaint.priority)} text-[10px]`}>
                        {complaint.priority}
                      </span>
                      {complaint.status === 'Reopened' && (
                        <span className="badge badge-escalated text-[10px]">
                          Citizen Disputed Resolution
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#8E9BAA] font-mono">
                      {new Date(complaint.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>
                  </div>

                  <h3 className="text-lg font-bold text-[#12345B] mb-2">{complaint.title}</h3>
                  <p className="text-xs text-[#66727A] line-clamp-2 leading-relaxed mb-4">{complaint.description}</p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#66727A] mb-4">
                    <span>📍 {complaint.location}</span>
                    <span>📂 {typeof complaint.category === 'object' ? complaint.category.name : 'Uncategorized'}</span>
                    <span>👤 {complaint.citizen?.name}</span>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E7E6E1]">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm text-xs rounded-lg cursor-pointer"
                      onClick={() => navigate(`/complaint/${complaint._id}`)}
                    >
                      View details →
                    </button>

                    {complaint.status !== 'Closed' && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm text-xs rounded-lg font-bold cursor-pointer"
                        onClick={() => {
                          setSelectedComplaint(complaint);
                          setNewStatus(complaint.status === 'Assigned' || complaint.status === 'Reopened' ? 'In Progress' : 'Resolved');
                          setRemarks(complaint.resolutionRemarks || '');
                        }}
                      >
                        Update Status / Upload Proof
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-5 text-xs text-[#66727A]">
              <span>
                Showing {(currentPage - 1) * complaintsPerPage + 1}–
                {Math.min(currentPage * complaintsPerPage, filteredComplaints.length)} of {filteredComplaints.length} complaints
              </span>
              {totalPages > 1 && (
                <nav aria-label="Assigned complaint pagination" className="flex items-center gap-3">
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

        {/* Modal for Status Update */}
        {selectedComplaint && (
          <div className="modal-overlay" onClick={() => setSelectedComplaint(null)}>
            <div className="modal rounded-2xl" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-black text-[#12345B]">
                    Update Complaint Status
                  </h3>
                  <span className="complaint-id text-xs mt-1">{selectedComplaint.complaintId}</span>
                </div>
                <button
                  type="button"
                  className="text-gray-400 hover:text-gray-600 text-lg cursor-pointer"
                  onClick={() => setSelectedComplaint(null)}
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleUpdateStatus} className="space-y-4">
                <div>
                  <label className="form-label text-xs uppercase tracking-wider text-[#66727A]">
                    Target Status *
                  </label>
                  <select
                    className="form-input rounded-lg text-sm"
                    value={newStatus}
                    onChange={e => setNewStatus(e.target.value as 'In Progress' | 'Resolved')}
                    required
                  >
                    <option value="In Progress">In Progress (Field crew dispatched / work ongoing)</option>
                    <option value="Resolved">Resolved (Work completed, ready for citizen verification)</option>
                  </select>
                </div>

                <div>
                  <label className="form-label text-xs uppercase tracking-wider text-[#66727A]">
                    Resolution / Progress Remarks *
                  </label>
                  <textarea
                    className="form-input rounded-lg text-sm"
                    rows={4}
                    placeholder={newStatus === 'Resolved' ? 'Describe the work executed to fix the problem...' : 'Describe current progress made...'}
                    value={remarks}
                    onChange={e => setRemarks(e.target.value)}
                    required
                  />
                  <span className="text-[11px] text-[#8E9BAA] mt-1 block">
                    This transparent reason will be immediately visible to the citizen and admin.
                  </span>
                </div>

                {newStatus === 'Resolved' && (
                  <div>
                    <label className="form-label text-xs uppercase tracking-wider text-[#66727A]">
                      Resolution Proof Photograph (Optional)
                    </label>
                    <input
                      type="file"
                      className="form-input rounded-lg text-sm"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={e => {
                        if (e.target.files && e.target.files[0]) {
                          setResolutionPhoto(e.target.files[0]);
                        }
                      }}
                    />
                    <span className="text-[11px] text-[#8E9BAA] mt-1 block">
                      Upload evidence showing the completed repair for citizen inspection.
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E7E6E1]">
                  <button
                    type="button"
                    className="btn btn-secondary px-4 py-2 text-xs rounded-lg cursor-pointer"
                    onClick={() => setSelectedComplaint(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary px-5 py-2 text-xs font-bold rounded-lg cursor-pointer"
                    disabled={submitting}
                  >
                    {submitting ? 'Updating...' : 'Save & Notify Citizen'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
