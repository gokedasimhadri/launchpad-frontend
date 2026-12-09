import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  Sparkles,
  Users,
  Layers,
  IndianRupee,
  Link as LinkIcon,
  ToggleLeft,
  ToggleRight,
  ClipboardList,
  Lock,
  User,
  Shield
} from 'lucide-react';
import './ClubEvents.css';

const ClubEvents = () => {
  // Current authenticated user & role
  const getCurrentUser = () => {
    try {
      const user = JSON.parse(localStorage.getItem('userAccount') || '{}');
      const userRole = (localStorage.getItem('userRole') || '').toLowerCase();
      const username = (user.username || '').trim();
      const isDean = userRole === 'dean' || username.toLowerCase() === 'dean';
      return { user, userRole, username, isDean };
    } catch {
      return { user: {}, userRole: '', username: '', isDean: false };
    }
  };

  const { isDean, username: currentUsername } = getCurrentUser();

  const [events, setEvents] = useState([]);
  const [availableRoles, setAvailableRoles] = useState([]);
  const [filterRole, setFilterRole] = useState(isDean ? 'all' : (currentUsername || ''));
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRegistration, setFilterRegistration] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  // Modal states
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [eventToDelete, setEventToDelete] = useState(null);
  const [formError, setFormError] = useState('');

  // Toast notification
  const [toast, setToast] = useState(null);
  const [copiedSlug, setCopiedSlug] = useState(null);

  // Form Fields
  const [formData, setFormData] = useState({
    name: '',
    amount: '',
    registration: 'open',
    registrationClosingDate: '',
    slug_link: '',
    status: 'active',
    role: !isDean ? currentUsername : '',
    password: '',
    teamType: 'per_head',
    personsCount: 2
  });

  const backendUrl = import.meta.env.VITE_API_URL;

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Helper to slugify string
  const generateSlug = (text) => {
    return text
      .toString()
      .toLowerCase()
      .trim()
      .replace(/[\s\W-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  // Fetch available roles (for Dean)
  const fetchRoles = async () => {
    try {
      const res = await fetch(`${backendUrl}/api/club-events/roles`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setAvailableRoles(data.data);
      }
    } catch (err) {
      console.error('Error fetching roles:', err);
    }
  };

  useEffect(() => {
    if (isDean) {
      fetchRoles();
    }
  }, [isDean]);

  // Fetch events
  const fetchEvents = async () => {
    setIsLoading(true);
    try {
      const activeRole = !isDean ? currentUsername : (filterRole !== 'all' ? filterRole : '');
      const queryParams = new URLSearchParams();
      if (activeRole) {
        queryParams.append('role', activeRole);
      }
      if (filterStatus && filterStatus !== 'all') {
        queryParams.append('status', filterStatus);
      }
      if (filterRegistration && filterRegistration !== 'all') {
        queryParams.append('registration', filterRegistration);
      }

      const queryString = queryParams.toString();
      const response = await fetch(`${backendUrl}/api/club-events${queryString ? `?${queryString}` : ''}`);
      const data = await response.json();
      if (data.success && Array.isArray(data.data)) {
        let list = data.data;
        // Non-dean user: strictly filter events to only their own role
        if (!isDean && currentUsername) {
          list = list.filter(e => (e.role || '').trim().toLowerCase() === currentUsername.toLowerCase());
        }
        setEvents(list);

        // Populate available roles for Dean if not yet loaded
        if (isDean && availableRoles.length === 0) {
          const distinct = Array.from(new Set(data.data.map(e => (e.role || '').trim()).filter(Boolean)));
          if (distinct.length > 0) setAvailableRoles(distinct);
        }
      } else {
        showToast(data.message || 'Failed to fetch events', 'error');
      }
    } catch (err) {
      console.error('Error fetching club events:', err);
      showToast('Network error while connecting to server', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [filterRole, filterStatus, filterRegistration]);

  // Handle open Add Modal
  const handleOpenAddModal = () => {
    setEditingEvent(null);
    setFormData({
      name: '',
      amount: '',
      registration: 'open',
      registrationClosingDate: '',
      slug_link: '',
      status: 'active',
      role: !isDean ? currentUsername : (filterRole !== 'all' ? filterRole : ''),
      password: '',
      teamType: 'per_head',
      personsCount: 2
    });
    setFormError('');
    setIsFormModalOpen(true);
  };

  // Handle open Edit Modal
  const handleOpenEditModal = (event) => {
    setEditingEvent(event);
    setFormData({
      name: event.name || '',
      amount: event.amount !== undefined ? event.amount : '',
      registration: event.registration || 'open',
      registrationClosingDate: event.registrationClosingDate
        ? new Date(event.registrationClosingDate).toISOString().split('T')[0]
        : '',
      slug_link: event.slug_link || '',
      status: event.status || 'active',
      role: event.role || (!isDean ? currentUsername : ''),
      password: event.password || '',
      teamType: event.teamType || 'per_head',
      personsCount: event.personsCount || event.maxTeamSize || event.minTeamSize || 2
    });
    setFormError('');
    setIsFormModalOpen(true);
  };

  // Name change handler with auto-slug generation
  const handleNameChange = (e) => {
    const val = e.target.value;
    // Auto-update slug if user hasn't explicitly customized it or it was empty/matching
    const currentGenerated = generateSlug(formData.name);
    const shouldAutoSlug = !editingEvent && (!formData.slug_link || formData.slug_link === currentGenerated);

    setFormData(prev => ({
      ...prev,
      name: val,
      slug_link: shouldAutoSlug ? generateSlug(val) : prev.slug_link
    }));
  };

  // Form submit (Add or Edit)
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formData.name.trim()) {
      setFormError('Please enter the Club Event Name.');
      return;
    }

    if (formData.amount === '' || isNaN(Number(formData.amount)) || Number(formData.amount) < 0) {
      setFormError('Please enter a valid amount (0 or greater).');
      return;
    }

    const cleanSlug = generateSlug(formData.slug_link || formData.name);
    if (!cleanSlug) {
      setFormError('Please provide a valid slug link.');
      return;
    }

    if (formData.teamType === 'per_team') {
      const count = parseInt(formData.personsCount, 10);
      if (isNaN(count) || count < 1) {
        setFormError('Persons count must be at least 1.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        amount: Number(formData.amount),
        registration: formData.registration,
        registrationClosingDate: formData.registrationClosingDate || null,
        slug_link: cleanSlug,
        status: formData.status,
        role: !isDean ? currentUsername : (formData.role ? formData.role.trim() : ''),
        password: formData.password ? formData.password.trim() : '',
        teamType: formData.teamType,
        personsCount: formData.teamType === 'per_team' ? Number(formData.personsCount) : 1,
        minTeamSize: formData.teamType === 'per_team' ? Number(formData.personsCount) : 1,
        maxTeamSize: formData.teamType === 'per_team' ? Number(formData.personsCount) : 1,
      };

      const url = editingEvent
        ? `${backendUrl}/api/club-events/${editingEvent._id}`
        : `${backendUrl}/api/club-events`;

      const method = editingEvent ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        setFormError(result.message || 'Failed to save club event.');
        setIsSubmitting(false);
        return;
      }

      showToast(
        editingEvent
          ? `Event "${result.data.name}" updated successfully!`
          : `Event "${result.data.name}" created successfully!`,
        'success'
      );

      setIsFormModalOpen(false);
      fetchEvents();
    } catch (err) {
      console.error('Error saving event:', err);
      setFormError('An unexpected server error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Delete Confirmation
  const handleOpenDeleteModal = (event) => {
    setEventToDelete(event);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!eventToDelete) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`${backendUrl}/api/club-events/${eventToDelete._id}`, {
        method: 'DELETE'
      });
      const result = await res.json();

      if (res.ok && result.success) {
        showToast(`Event "${eventToDelete.name}" deleted successfully.`, 'success');
        setIsDeleteModalOpen(false);
        setEventToDelete(null);
        fetchEvents();
      } else {
        showToast(result.message || 'Failed to delete event', 'error');
      }
    } catch (err) {
      console.error('Error deleting event:', err);
      showToast('Network error while deleting event', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Quick toggle Registration (open/closed)
  const handleToggleRegistration = async (event) => {
    try {
      const res = await fetch(`${backendUrl}/api/club-events/${event._id}/toggle-registration`, {
        method: 'PATCH'
      });
      const result = await res.json();
      if (res.ok && result.success) {
        showToast(`Registration for "${event.name}" is now ${result.data.registration.toUpperCase()}.`);
        setEvents(prev => prev.map(ev => ev._id === event._id ? result.data : ev));
      }
    } catch (err) {
      console.error('Error toggling registration:', err);
    }
  };

  // Quick toggle Status (active/inactive)
  const handleToggleStatus = async (event) => {
    try {
      const res = await fetch(`${backendUrl}/api/club-events/${event._id}/toggle-status`, {
        method: 'PATCH'
      });
      const result = await res.json();
      if (res.ok && result.success) {
        showToast(`Status for "${event.name}" is now ${result.data.status.toUpperCase()}.`);
        setEvents(prev => prev.map(ev => ev._id === event._id ? result.data : ev));
      }
    } catch (err) {
      console.error('Error toggling status:', err);
    }
  };

  // Copy slug link to clipboard
  const handleCopySlug = (slug) => {
    const fullUrl = `${window.location.origin}/event/${slug}`;
    navigator.clipboard.writeText(fullUrl).then(() => {
      setCopiedSlug(slug);
      showToast(`Link copied: ${fullUrl}`);
      setTimeout(() => setCopiedSlug(null), 2500);
    });
  };

  // Filtered Events (strictly role-scoped)
  const filteredEvents = events.filter(event => {
    // Non-dean user: only see events matching their logged-in role
    if (!isDean && currentUsername) {
      if ((event.role || '').trim().toLowerCase() !== currentUsername.toLowerCase()) {
        return false;
      }
    } else if (isDean && filterRole !== 'all') {
      if ((event.role || '').trim().toLowerCase() !== filterRole.toLowerCase()) {
        return false;
      }
    }

    const matchesSearch =
      (event.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (event.slug_link || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (event.role || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesReg =
      filterRegistration === 'all' ||
      (event.registration || '').toLowerCase() === filterRegistration;

    const matchesStatus =
      filterStatus === 'all' ||
      (event.status || '').toLowerCase() === filterStatus;

    return matchesSearch && matchesReg && matchesStatus;
  });

  // Calculate Statistics (scoped strictly to the role-filtered events)
  const totalCount = filteredEvents.length;
  const activeCount = filteredEvents.filter(e => e.status === 'active').length;
  const openCount = filteredEvents.filter(e => e.registration === 'open').length;
  const inactiveCount = filteredEvents.filter(e => e.status === 'inactive').length;

  return (
    <div className="club-events-page">
      {/* Toast Notification */}
      {toast && (
        <div className={`toast-banner ${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Sub Navigation Tabs under Events */}
      <div className="sub-nav-tabs">
        <button className="sub-nav-tab active">
          <Sparkles size={16} />
          <span>Club Events</span>
          <span className="tab-badge">{totalCount}</span>
        </button>
        <Link to="/dashboard/events/registrations" className="sub-nav-tab">
          <ClipboardList size={16} />
          <span>Registrations</span>
        </Link>
      </div>

      {/* Page Header */}
      <div className="club-events-header">
        <div className="header-title-area">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sparkles size={28} style={{ color: 'var(--primary-color)' }} />
              Club Events Management
            </h1>
            {!isDean && currentUsername && (
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.82rem',
                fontWeight: '600',
                padding: '0.25rem 0.75rem',
                borderRadius: '20px',
                background: 'rgba(37, 99, 235, 0.1)',
                border: '1px solid rgba(37, 99, 235, 0.25)',
                color: '#1d4ed8'
              }}>
                <User size={14} />
                <span>Role: {currentUsername}</span>
              </span>
            )}
          </div>
          <p style={{ marginTop: '0.35rem' }}>
            {!isDean && currentUsername
              ? `Displaying events exclusively managed under role "${currentUsername}".`
              : 'Create, customize, and oversee student club events, registration fees, and public slugs.'}
          </p>
        </div>
        <button className="create-event-btn" onClick={handleOpenAddModal}>
          <Plus size={20} />
          <span>Add Club Event</span>
        </button>
      </div>

      {/* Stats Cards Grid */}
      <div className="events-stats-grid">
        <div className="stat-card glass-card">
          <div className="stat-icon-wrapper blue">
            <Layers size={22} />
          </div>
          <div className="stat-meta">
            <div className="stat-label">Total Events</div>
            <div className="stat-val">{totalCount}</div>
          </div>
        </div>

        <div className="stat-card glass-card">
          <div className="stat-icon-wrapper green">
            <CheckCircle2 size={22} />
          </div>
          <div className="stat-meta">
            <div className="stat-label">Active Events</div>
            <div className="stat-val">{activeCount}</div>
          </div>
        </div>

        <div className="stat-card glass-card">
          <div className="stat-icon-wrapper purple">
            <Users size={22} />
          </div>
          <div className="stat-meta">
            <div className="stat-label">Registrations Open</div>
            <div className="stat-val">{openCount}</div>
          </div>
        </div>

        <div className="stat-card glass-card">
          <div className="stat-icon-wrapper amber">
            <AlertCircle size={22} />
          </div>
          <div className="stat-meta">
            <div className="stat-label">Inactive Events</div>
            <div className="stat-val">{inactiveCount}</div>
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="events-controls-bar glass-card">
        <div className="events-search-box">
          <Search size={18} className="events-search-icon" />
          <input
            type="text"
            placeholder="Search by event name or slug link..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Role Filter: For Dean, a selector; For Club Manager, a locked role badge */}
        {isDean ? (
          <div className="events-filter-box">
            <User size={18} className="events-filter-icon" />
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              title="Filter by Role Username"
            >
              <option value="all">All Roles</option>
              {availableRoles.map(r => (
                <option key={r} value={r}>Role: {r}</option>
              ))}
            </select>
          </div>
        ) : (
          <div className="role-locked-pill" style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.5rem 0.85rem',
            background: 'rgba(37, 99, 235, 0.08)',
            border: '1px solid rgba(37, 99, 235, 0.25)',
            borderRadius: '8px',
            color: '#1d4ed8',
            fontWeight: '600',
            fontSize: '0.85rem',
            whiteSpace: 'nowrap'
          }}>
            <User size={16} />
            <span>Role: {currentUsername}</span>
          </div>
        )}

        <div className="events-filter-box">
          <Filter size={18} className="events-filter-icon" />
          <select
            value={filterRegistration}
            onChange={(e) => setFilterRegistration(e.target.value)}
          >
            <option value="all">All Registrations</option>
            <option value="open">Open Only</option>
            <option value="closed">Closed Only</option>
          </select>
        </div>

        <div className="events-filter-box">
          <Filter size={18} className="events-filter-icon" />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>

        <button className="refresh-btn" onClick={fetchEvents} title="Refresh list">
          <RefreshCw size={16} className={isLoading ? 'spin-icon' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Table Data View */}
      <div className="events-table-wrapper glass-card">
        <table className="events-table">
          <thead>
            <tr>
              <th style={{ width: '60px' }}>S.No</th>
              <th>Club Event Name</th>
              <th>Role Username</th>
              <th>Amount</th>
              <th>Team Type</th>
              <th>Registration</th>
              <th>Slug Link</th>
              <th>Status</th>
              <th>Created Date</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan="10" style={{ textAlign: 'center', padding: '3rem' }}>
                  <div className="loading-spinner" style={{ margin: '0 auto 1rem' }}></div>
                  <p style={{ color: 'var(--text-muted)' }}>Loading club events...</p>
                </td>
              </tr>
            ) : filteredEvents.length > 0 ? (
              filteredEvents.map((event, index) => (
                <tr key={event._id}>
                  <td>{index + 1}</td>
                  <td>
                    <div className="event-name-cell">
                      <div className="event-icon-avatar">
                        {event.name ? event.name.charAt(0).toUpperCase() : 'E'}
                      </div>
                      <div className="event-name-title">{event.name}</div>
                    </div>
                  </td>
                  <td>
                    {event.role ? (
                      <span style={{
                        background: 'rgba(13, 35, 59, 0.08)',
                        color: 'var(--primary-color)',
                        padding: '0.2rem 0.65rem',
                        borderRadius: '6px',
                        fontWeight: '600',
                        fontSize: '0.82rem'
                      }}>
                        {event.role}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>-</span>
                    )}
                  </td>
                  <td>
                    <span className="amount-tag">
                      ₹{event.amount !== undefined ? event.amount : 0}
                    </span>
                  </td>
                  <td>
                    {event.teamType === 'per_team' ? (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        background: 'rgba(59, 130, 246, 0.1)',
                        color: '#2563eb',
                        padding: '0.25rem 0.65rem',
                        borderRadius: '6px',
                        fontSize: '0.8rem',
                        fontWeight: '600'
                      }}>
                        <Users size={12} />
                        <span>Per Team ({event.personsCount || event.maxTeamSize || event.minTeamSize || 2} Persons)</span>
                      </span>
                    ) : (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        background: 'rgba(16, 185, 129, 0.1)',
                        color: '#059669',
                        padding: '0.25rem 0.65rem',
                        borderRadius: '6px',
                        fontSize: '0.8rem',
                        fontWeight: '600'
                      }}>
                        <User size={12} />
                        <span>Per Head</span>
                      </span>
                    )}
                  </td>
                  <td>
                    <button
                      className={`status-pill ${event.registration}`}
                      onClick={() => handleToggleRegistration(event)}
                      title="Click to toggle registration state"
                    >
                      <span className="status-dot"></span>
                      <span>{event.registration}</span>
                    </button>
                  </td>
                  <td>
                    <div className="slug-cell" title={`Full Link: ${window.location.origin}/event/${event.slug_link}`}>
                      <span>/{event.slug_link}</span>
                      <button
                        className="copy-slug-btn"
                        onClick={() => handleCopySlug(event.slug_link)}
                        title="Copy full slug link"
                      >
                        {copiedSlug === event.slug_link ? (
                          <Check size={14} style={{ color: '#10b981' }} />
                        ) : (
                          <Copy size={14} />
                        )}
                      </button>
                    </div>
                  </td>
                  <td>
                    <button
                      className={`status-pill ${event.status}`}
                      onClick={() => handleToggleStatus(event)}
                      title="Click to toggle status"
                    >
                      <span className="status-dot"></span>
                      <span>{event.status}</span>
                    </button>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    {event.createdAt ? new Date(event.createdAt).toLocaleDateString() : 'N/A'}
                  </td>
                  <td>
                    <div className="table-actions" style={{ justifyContent: 'flex-end', gap: '0.4rem' }}>
                      <Link
                        to={`/dashboard/events/registrations?eventId=${event._id}`}
                        className="action-btn"
                        style={{ color: 'var(--primary-color)' }}
                        title="View Event Registrations"
                      >
                        <ClipboardList size={16} />
                      </Link>
                      <button
                        className="action-btn edit"
                        onClick={() => handleOpenEditModal(event)}
                        title="Edit Event"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        className="action-btn delete"
                        onClick={() => handleOpenDeleteModal(event)}
                        title="Delete Event"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="10">
                  <div className="empty-events-state">
                    <div className="empty-events-icon">
                      <Calendar size={32} />
                    </div>
                    <h3>No Club Events Found</h3>
                    <p>
                      {searchQuery || filterRegistration !== 'all' || filterStatus !== 'all'
                        ? 'No events match your current filter settings. Try adjusting the search or filters.'
                        : 'There are no club events created yet. Click the button below to add your first event.'}
                    </p>
                    {(!searchQuery && filterRegistration === 'all' && filterStatus === 'all') && (
                      <button className="create-event-btn" onClick={handleOpenAddModal} style={{ marginTop: '0.5rem' }}>
                        <Plus size={18} />
                        <span>Create Club Event</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Event Modal */}
      {isFormModalOpen && (
        <div className="modal-overlay" onClick={() => !isSubmitting && setIsFormModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                <Sparkles size={20} style={{ color: 'var(--primary-color)' }} />
                <span>{editingEvent ? 'Edit Club Event' : 'Add New Club Event'}</span>
              </h3>
              <button
                className="modal-close-btn"
                onClick={() => !isSubmitting && setIsFormModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitForm}>
              <div className="modal-body">
                {formError && (
                  <div className="form-error-alert">
                    <AlertCircle size={18} />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Club Event Name */}
                <div className="form-group">
                  <label className="form-label">
                    Club Event Name <span className="required-star">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. AI & Robotics Hackathon 2026"
                    value={formData.name}
                    onChange={handleNameChange}
                    required
                  />
                </div>

                {/* Amount */}
                <div className="form-group">
                  <label className="form-label">
                    Amount (INR ₹) <span className="required-star">*</span>
                  </label>
                  <div className="form-input-group">
                    <span className="input-prefix-icon">₹</span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      className="form-input has-prefix"
                      placeholder="e.g. 150 (Enter 0 for free event)"
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                      required
                    />
                  </div>
                </div>

                {/* Team Type Dropdown */}
                <div className="form-group">
                  <label className="form-label">
                    Team Type <span className="required-star">*</span>
                  </label>
                  <div className="form-input-group">
                    <Users size={16} className="input-prefix-icon" />
                    <select
                      className="form-input has-prefix"
                      value={formData.teamType}
                      onChange={(e) => setFormData({ ...formData, teamType: e.target.value })}
                      required
                    >
                      <option value="per_head">Per Head (Single Person)</option>
                      <option value="per_team">Per Team</option>
                    </select>
                  </div>
                  <span className="helper-text" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {formData.teamType === 'per_head'
                      ? 'Single person registration for this event'
                      : 'Team participation event with multiple members'}
                  </span>
                </div>

                {/* If Per Team: Ask for persons count for this event */}
                {formData.teamType === 'per_team' && (
                  <div style={{
                    background: 'var(--background-light, rgba(0, 0, 0, 0.02))',
                    padding: '0.85rem 1rem',
                    borderRadius: '10px',
                    border: '1px dashed var(--border-color, #e2e8f0)',
                    marginBottom: '1rem'
                  }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">
                        Persons Count <span className="required-star">*</span>
                      </label>
                      <input
                        type="number"
                        min="1"
                        className="form-input"
                        placeholder="e.g. 4"
                        value={formData.personsCount}
                        onChange={(e) => setFormData({ ...formData, personsCount: e.target.value })}
                        required
                      />
                      <span className="helper-text" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                        Specify the number of persons for this event
                      </span>
                    </div>
                  </div>
                )}

                {/* Registration (Open / Closed) */}
                <div className="form-group">
                  <label className="form-label">
                    Registration <span className="required-star">*</span>
                  </label>
                  <div className="segmented-control">
                    <button
                      type="button"
                      className={`segment-btn ${formData.registration === 'open' ? 'active open' : ''}`}
                      onClick={() => setFormData({ ...formData, registration: 'open' })}
                    >
                      <CheckCircle2 size={16} />
                      <span>Open</span>
                    </button>
                    <button
                      type="button"
                      className={`segment-btn ${formData.registration === 'closed' ? 'active closed' : ''}`}
                      onClick={() => setFormData({ ...formData, registration: 'closed' })}
                    >
                      <X size={16} />
                      <span>Closed</span>
                    </button>
                  </div>
                </div>

                {/* Registration Closing Date */}
                <div className="form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="form-label" style={{ marginBottom: 0 }}>
                      Registration Closing Date
                    </label>
                    {formData.registrationClosingDate && (
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, registrationClosingDate: '' })}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#ef4444',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          padding: 0
                        }}
                      >
                        Clear date
                      </button>
                    )}
                  </div>
                  <div className="form-input-group" style={{ marginTop: '0.45rem' }}>
                    <Calendar size={16} className="input-prefix-icon" />
                    <input
                      type="date"
                      className="form-input has-prefix"
                      value={formData.registrationClosingDate}
                      onChange={(e) => setFormData({ ...formData, registrationClosingDate: e.target.value })}
                    />
                  </div>
                  <span className="helper-text" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Optional: Displays closing date notice on the public registration link
                  </span>
                </div>

                {/* Slug Link */}
                <div className="form-group">
                  <label className="form-label">
                    Slug Link <span className="required-star">*</span>
                  </label>
                  <div className="form-input-group">
                    <LinkIcon size={16} className="input-prefix-icon" />
                    <input
                      type="text"
                      className="form-input has-prefix"
                      placeholder="e.g. robotics-hackathon-2026"
                      value={formData.slug_link}
                      onChange={(e) => setFormData({ ...formData, slug_link: generateSlug(e.target.value) })}
                      required
                    />
                  </div>
                  <div className="slug-preview-box">
                    <span>
                      Public URL: <span className="slug-preview-text">/event/{formData.slug_link || 'your-slug'}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, slug_link: generateSlug(prev.name) }))}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--primary-color)',
                        fontSize: '0.78rem',
                        cursor: 'pointer',
                        textDecoration: 'underline'
                      }}
                    >
                      Reset from name
                    </button>
                  </div>
                </div>

                {/* Role / Username for login */}
                <div className="form-group">
                  <label className="form-label">
                    Role Name / Username (For Frontend Login)
                  </label>
                  <div className="form-input-group">
                    <Users size={16} className="input-prefix-icon" />
                    <input
                      type="text"
                      className="form-input has-prefix"
                      placeholder="e.g. leoclub or robotics_admin"
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      disabled={!isDean}
                      style={!isDean ? { background: 'rgba(0, 0, 0, 0.05)', cursor: 'not-allowed' } : {}}
                    />
                  </div>
                  <span className="helper-text" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {!isDean
                      ? `Role locked to your authenticated account: "${currentUsername}"`
                      : 'Username used to log into frontend with event privileges'}
                  </span>
                </div>

                {/* Password for login */}
                <div className="form-group">
                  <label className="form-label">
                    Role Password
                  </label>
                  <div className="form-input-group">
                    <Lock size={16} className="input-prefix-icon" />
                    <input
                      type="password"
                      className="form-input has-prefix"
                      placeholder="Enter password for role"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    />
                  </div>
                  <span className="helper-text" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Password required for role login
                  </span>
                </div>

                {/* Status (Active / Inactive) */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">
                    Status <span className="required-star">*</span>
                  </label>
                  <div className="segmented-control">
                    <button
                      type="button"
                      className={`segment-btn ${formData.status === 'active' ? 'active active-status' : ''}`}
                      onClick={() => setFormData({ ...formData, status: 'active' })}
                    >
                      <CheckCircle2 size={16} />
                      <span>Active</span>
                    </button>
                    <button
                      type="button"
                      className={`segment-btn ${formData.status === 'inactive' ? 'active inactive-status' : ''}`}
                      onClick={() => setFormData({ ...formData, status: 'inactive' })}
                    >
                      <AlertCircle size={16} />
                      <span>Inactive</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="cancel-modal-btn"
                  onClick={() => setIsFormModalOpen(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="save-modal-btn"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <div className="loading-spinner" style={{ width: 16, height: 16, borderWidth: 2 }}></div>
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} />
                      <span>{editingEvent ? 'Update Event' : 'Create Event'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && eventToDelete && (
        <div className="modal-overlay" onClick={() => !isSubmitting && setIsDeleteModalOpen(false)}>
          <div className="modal-card" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ color: '#ef4444' }}>
                <AlertCircle size={20} />
                <span>Confirm Event Deletion</span>
              </h3>
              <button
                className="modal-close-btn"
                onClick={() => !isSubmitting && setIsDeleteModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-main)', marginBottom: '0.8rem', lineHeight: 1.5 }}>
                Are you sure you want to permanently delete{' '}
                <strong>"{eventToDelete.name}"</strong>?
              </p>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                This event with slug <code>/{eventToDelete.slug_link}</code> will be removed. This action cannot be reversed.
              </p>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="cancel-modal-btn"
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="delete-confirm-btn"
                onClick={handleConfirmDelete}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClubEvents;
