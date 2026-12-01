import React, { useState, useEffect, useContext, useMemo } from 'react';
import { authContext } from '../context/authContext';
import api from '../utils/axios';
import { useNavigate } from 'react-router-dom';
import { FaPlus, FaTrash, FaCheck, FaTimes, FaGlobe } from 'react-icons/fa';

const AdminDashboard = () => {
    const { user } = useContext(authContext);
    const navigate = useNavigate();
    const [events, setEvents] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [bookingFilter, setBookingFilter] = useState('all');
    const [loading, setLoading] = useState(true);

    const [showEventForm, setShowEventForm] = useState(false);
    const [formData, setFormData] = useState({
        title: '', description: '', date: '', location: '', category: '', totalSeats: '', ticketPrice: '', image: ''
    });

    useEffect(() => {
        if (!user || user.role !== 'admin') {
            navigate('/login');
            return;
        }
        fetchData();
    }, [user, navigate]);

    const fetchData = async () => {
        try {
            const [eventsRes, bookingsRes] = await Promise.all([
                api.get('/events'),
                api.get('/bookings/my')
            ]);
            setEvents(eventsRes.data);
            setBookings(bookingsRes.data);
        } catch (error) {
            console.error('Error fetching admin data', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateEvent = async (e) => {
        e.preventDefault();
        try {
            await api.post('/events', formData);
            setShowEventForm(false);
            setFormData({ title: '', description: '', date: '', location: '', category: '', totalSeats: '', ticketPrice: '', image: '' });
            fetchData();
        } catch (error) {
            alert(error.response?.data?.message || 'Error creating event');
        }
    };

    const handleDeleteEvent = async (id) => {
        if (window.confirm('Are you sure you want to delete this event?')) {
            try {
                await api.delete(`/events/${id}`);
                fetchData();
            } catch (error) {
                alert('Error deleting event');
            }
        }
    };

    const handleConfirmBooking = async (id, paymentStatus) => {
        try {
            await api.put(`/bookings/${id}/confirm`, { paymentStatus });
            fetchData();
        } catch (error) {
            alert(error.response?.data?.message || 'Error confirming booking');
        }
    };

    const handleCancelBooking = async (id) => {
        if (window.confirm("Cancel this user's booking request?")) {
            try {
                await api.delete(`/bookings/${id}`);
                fetchData();
            } catch (error) {
                alert(error.response?.data?.message || 'Error cancelling booking');
            }
        }
    };

    const filteredBookings = useMemo(() => {
        if (bookingFilter === 'all') return bookings;
        return bookings.filter((b) => b.status === bookingFilter);
    }, [bookings, bookingFilter]);

    if (loading) {
        return (
            <div className="max-w-7xl mx-auto space-y-6 animate-pulse">
                <div className="h-28 bg-slate-200 rounded-2xl"></div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[1, 2, 3].map((i) => <div key={i} className="h-24 bg-slate-200 rounded-2xl"></div>)}
                </div>
            </div>
        );
    }

    const totalRevenue = bookings.reduce(
        (sum, b) => (b.paymentStatus === 'paid' && b.status === 'confirmed' ? sum + b.amount : sum),
        0
    );
    const paidClients = new Set(
        bookings.filter((b) => b.paymentStatus === 'paid' && b.status === 'confirmed').map((b) => b.userId?._id)
    ).size;
    const pendingCount = bookings.filter((b) => b.status === 'pending').length;

    return (
        <div className="max-w-7xl mx-auto">
            {/* Header Banner */}
            <div className="bg-slate-950 text-white rounded-2xl p-6 sm:p-8 mb-8 border border-slate-800 shadow-sm flex flex-col md:flex-row justify-between items-center gap-6 text-center md:text-left">
                <div>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-indigo-400">Admin Console</span>
                    <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">Event &amp; Booking Operations</h1>
                    <p className="text-slate-400 text-sm mt-1">Publish events, monitor capacity, and approve booking requests with automatic Brevo notifications.</p>
                </div>
                <button
                    onClick={() => setShowEventForm(!showEventForm)}
                    className="w-full md:w-auto inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold py-3 px-5 rounded-xl transition shadow-sm cursor-pointer shrink-0"
                >
                    <FaPlus className="text-xs" />
                    {showEventForm ? 'Close Form' : 'Create New Event'}
                </button>
            </div>

            {/* KPI Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                    <div>
                        <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Confirmed Revenue</p>
                        <h3 className="text-3xl font-extrabold text-emerald-600">₹{totalRevenue}</h3>
                    </div>
                    <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center text-xl font-bold">₹</div>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                    <div>
                        <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Paid Attendees</p>
                        <h3 className="text-3xl font-extrabold text-indigo-600">{paidClients}</h3>
                    </div>
                    <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center text-sm font-bold">USERS</div>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between">
                    <div>
                        <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Pending Approvals</p>
                        <h3 className="text-3xl font-extrabold text-amber-600">{pendingCount}</h3>
                    </div>
                    <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center text-sm font-bold">QUEUE</div>
                </div>
            </div>

            {showEventForm && (
                <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-200 mb-8">
                    <h2 className="text-xl font-extrabold mb-6 text-slate-900">Publish New Event</h2>
                    <form onSubmit={handleCreateEvent} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input required type="text" placeholder="Event Title" className="border border-slate-300 px-4 py-3 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} />
                        <input required type="text" placeholder="Category (e.g., Technology, Music)" className="border border-slate-300 px-4 py-3 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} />
                        <input required type="date" className="border border-slate-300 px-4 py-3 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} />
                        <input required type="text" placeholder="Venue & City" className="border border-slate-300 px-4 py-3 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} />
                        <input required type="number" min="1" placeholder="Total Seats" className="border border-slate-300 px-4 py-3 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" value={formData.totalSeats} onChange={(e) => setFormData({ ...formData, totalSeats: e.target.value })} />
                        <input required type="number" min="0" placeholder="Ticket Price (0 for free)" className="border border-slate-300 px-4 py-3 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" value={formData.ticketPrice} onChange={(e) => setFormData({ ...formData, ticketPrice: e.target.value })} />
                        <div className="md:col-span-2">
                            <input type="text" placeholder="Cover Image URL (optional)" className="w-full border border-slate-300 px-4 py-3 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none" value={formData.image} onChange={(e) => setFormData({ ...formData, image: e.target.value })} />
                        </div>
                        <textarea required placeholder="Event Description" className="border border-slate-300 px-4 py-3 rounded-xl text-sm md:col-span-2 h-28 focus:ring-2 focus:ring-indigo-500 outline-none" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
                        <button type="submit" className="md:col-span-2 bg-slate-900 text-white text-sm font-bold py-3.5 rounded-xl hover:bg-indigo-600 transition cursor-pointer">
                            Publish Event
                        </button>
                    </form>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Events Section */}
                <div className="flex flex-col">
                    <h2 className="text-xl font-extrabold mb-4 text-slate-900 flex items-center gap-2.5">
                        <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 text-xs">{events.length}</span>
                        Managed Events
                    </h2>
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                        <ul className="divide-y divide-slate-100 max-h-[620px] overflow-y-auto">
                            {events.length === 0 ? (
                                <li className="p-8 text-slate-500 text-center text-sm">No events created yet.</li>
                            ) : (
                                events.map((event) => (
                                    <li key={event._id} className="p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:bg-slate-50 transition">
                                        <div>
                                            <div className="flex items-center gap-2 mb-1">
                                                <h4 className="font-bold text-slate-900 text-sm leading-tight">{event.title}</h4>
                                                {event.source === 'serpapi' && (
                                                    <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                                                        <FaGlobe className="text-[9px]" /> IRL
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                                                <span>{event.whenText || new Date(event.date).toLocaleDateString()}</span>
                                                <span className={`font-semibold ${event.availableSeats > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                                                    {event.availableSeats}/{event.totalSeats} seats
                                                </span>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => handleDeleteEvent(event._id)}
                                            className="inline-flex items-center gap-1.5 text-rose-600 hover:text-white hover:bg-rose-600 border border-rose-200 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer shrink-0"
                                        >
                                            <FaTrash className="text-[10px]" /> Delete
                                        </button>
                                    </li>
                                ))
                            )}
                        </ul>
                    </div>
                </div>

                {/* Bookings Section */}
                <div className="flex flex-col">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2.5">
                            <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">{filteredBookings.length}</span>
                            Booking Requests
                        </h2>
                        <div className="flex gap-1.5">
                            {['all', 'pending', 'confirmed', 'cancelled'].map((status) => (
                                <button
                                    key={status}
                                    type="button"
                                    onClick={() => setBookingFilter(status)}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize cursor-pointer ${
                                        bookingFilter === status
                                            ? 'bg-slate-900 text-white'
                                            : 'bg-white border border-slate-200 text-slate-600'
                                    }`}
                                >
                                    {status}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                        <ul className="divide-y divide-slate-100 max-h-[620px] overflow-y-auto">
                            {filteredBookings.length === 0 ? (
                                <li className="p-8 text-slate-500 text-center text-sm">No bookings match this filter.</li>
                            ) : (
                                filteredBookings.map((booking) => {
                                    const userName = booking.userId?.name || booking.userId?.username || 'User';
                                    const requestedDate = booking.createdAt || booking.bookedAt;
                                    const paymentLabel = (booking.paymentStatus || booking.paymentstatus || 'non-paid').replace(/[_-]/g, ' ');
                                    return (
                                        <li
                                            key={booking._id}
                                            className={`p-5 hover:bg-slate-50 transition border-l-4 ${
                                                booking.status === 'pending'
                                                    ? 'border-l-amber-400'
                                                    : booking.status === 'confirmed'
                                                        ? 'border-l-emerald-500'
                                                        : 'border-l-rose-400'
                                            }`}
                                        >
                                            <div className="flex justify-between items-start gap-3 mb-3">
                                                <h4 className="font-bold text-slate-900 text-sm leading-snug">
                                                    {booking.eventId?.title || 'Deleted Event'}
                                                </h4>
                                                <div className="flex flex-col gap-1 items-end shrink-0">
                                                    <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wider ${
                                                        booking.status === 'confirmed'
                                                            ? 'bg-emerald-100 text-emerald-700'
                                                            : booking.status === 'cancelled'
                                                                ? 'bg-rose-100 text-rose-700'
                                                                : 'bg-amber-100 text-amber-700'
                                                    }`}>
                                                        {booking.status}
                                                    </span>
                                                    {booking.status !== 'cancelled' && (
                                                        <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wider ${
                                                            booking.paymentStatus === 'paid'
                                                                ? 'bg-indigo-100 text-indigo-700'
                                                                : 'bg-slate-200 text-slate-700'
                                                        }`}>
                                                            {paymentLabel}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="bg-slate-50 rounded-xl p-3 mb-3 border border-slate-100 text-xs space-y-1">
                                                <p className="text-slate-700">
                                                    <strong className="text-slate-500 uppercase mr-1.5">User:</strong>
                                                    <span className="font-semibold">{userName}</span>{' '}
                                                    <span className="text-slate-400">({booking.userId?.email})</span>
                                                </p>
                                                <p className="text-slate-700">
                                                    <strong className="text-slate-500 uppercase mr-1.5">Amount:</strong>
                                                    <span className={booking.amount === 0 ? 'text-emerald-600 font-semibold' : 'font-semibold'}>
                                                        {booking.amount === 0 ? 'Free' : `₹${booking.amount}`}
                                                    </span>
                                                </p>
                                                <p className="text-slate-700">
                                                    <strong className="text-slate-500 uppercase mr-1.5">Requested:</strong>
                                                    <span>{requestedDate ? new Date(requestedDate).toLocaleString() : 'N/A'}</span>
                                                </p>
                                            </div>

                                            {booking.status === 'pending' && (
                                                <div className="flex flex-wrap gap-2">
                                                    <button
                                                        onClick={() => handleConfirmBooking(booking._id, 'paid')}
                                                        className="flex-1 min-w-[110px] inline-flex items-center justify-center gap-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white border border-emerald-200 text-xs font-bold py-2 px-3 rounded-xl transition cursor-pointer"
                                                    >
                                                        <FaCheck className="text-[10px]" /> Approve Paid
                                                    </button>
                                                    <button
                                                        onClick={() => handleConfirmBooking(booking._id, 'non-paid')}
                                                        className="flex-1 min-w-[110px] inline-flex items-center justify-center gap-1.5 bg-slate-100 text-slate-700 hover:bg-slate-800 hover:text-white border border-slate-200 text-xs font-bold py-2 px-3 rounded-xl transition cursor-pointer"
                                                    >
                                                        <FaCheck className="text-[10px]" /> Approve Unpaid
                                                    </button>
                                                    <button
                                                        onClick={() => handleCancelBooking(booking._id)}
                                                        className="inline-flex items-center justify-center gap-1 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white border border-rose-200 text-xs font-bold py-2 px-3 rounded-xl transition cursor-pointer"
                                                    >
                                                        <FaTimes className="text-[10px]" /> Reject
                                                    </button>
                                                </div>
                                            )}
                                        </li>
                                    );
                                })
                            )}
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;