import React, { useState, useEffect, useContext, useMemo } from 'react';
import { authContext } from '../context/authContext';
import api from '../utils/axios';
import { Link, useNavigate } from 'react-router-dom';
import { FaTicketAlt, FaTimesCircle, FaCheckCircle, FaClock, FaBan, FaArrowRight } from 'react-icons/fa';

const UserDashboard = () => {
    const { user } = useContext(authContext);
    const navigate = useNavigate();
    const [bookings, setBookings] = useState([]);
    const [statusFilter, setStatusFilter] = useState('all');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }
        fetchBookings();
    }, [user, navigate]);

    const fetchBookings = async () => {
        try {
            const { data } = await api.get('/bookings/my');
            setBookings(data);
        } catch (error) {
            console.error('Error fetching bookings', error);
        } finally {
            setLoading(false);
        }
    };

    const cancelBooking = async (id) => {
        if (window.confirm('Are you sure you want to cancel this booking request?')) {
            try {
                await api.delete(`/bookings/${id}`);
                fetchBookings();
            } catch (error) {
                alert(error.response?.data?.message || 'Error cancelling booking');
            }
        }
    };

    const stats = useMemo(() => ({
        total: bookings.length,
        confirmed: bookings.filter((b) => b.status === 'confirmed').length,
        pending: bookings.filter((b) => b.status === 'pending').length,
        cancelled: bookings.filter((b) => b.status === 'cancelled').length
    }), [bookings]);

    const filteredBookings = useMemo(() => {
        if (statusFilter === 'all') return bookings;
        return bookings.filter((b) => b.status === statusFilter);
    }, [bookings, statusFilter]);

    const displayName = user?.name || user?.username || 'User';

    if (loading) {
        return (
            <div className="max-w-6xl mx-auto space-y-6 animate-pulse">
                <div className="h-28 bg-slate-200 rounded-2xl"></div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {[1, 2, 3].map((i) => <div key={i} className="h-24 bg-slate-200 rounded-2xl"></div>)}
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto">
            {/* Profile Header */}
            <div className="bg-slate-950 text-white rounded-2xl p-6 sm:p-8 mb-8 border border-slate-800 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-4">
                    <div className="w-16 h-16 bg-indigo-600 text-white rounded-2xl flex items-center justify-center text-2xl font-extrabold uppercase shrink-0">
                        {displayName.charAt(0)}
                    </div>
                    <div>
                        <h1 className="text-2xl font-extrabold tracking-tight">Welcome back, {displayName}</h1>
                        <p className="text-slate-400 text-sm mt-1 flex items-center justify-center sm:justify-start gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                            {user?.email} • Attendee Workspace
                        </p>
                    </div>
                </div>
                <Link
                    to="/"
                    className="inline-flex items-center gap-2 bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold px-4 py-2.5 rounded-xl transition shrink-0"
                >
                    Browse Events <FaArrowRight />
                </Link>
            </div>

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Total Requests</p>
                    <p className="text-2xl font-extrabold text-slate-900">{stats.total}</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 mb-1 flex items-center gap-1.5"><FaCheckCircle /> Confirmed</p>
                    <p className="text-2xl font-extrabold text-slate-900">{stats.confirmed}</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-wider text-amber-600 mb-1 flex items-center gap-1.5"><FaClock /> Pending</p>
                    <p className="text-2xl font-extrabold text-slate-900">{stats.pending}</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-wider text-rose-600 mb-1 flex items-center gap-1.5"><FaBan /> Cancelled</p>
                    <p className="text-2xl font-extrabold text-slate-900">{stats.cancelled}</p>
                </div>
            </div>

            {/* Section Header & Filter */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2.5">
                    <FaTicketAlt className="text-indigo-600" /> My Event Bookings
                </h2>
                <div className="flex flex-wrap gap-2">
                    {['all', 'confirmed', 'pending', 'cancelled'].map((status) => (
                        <button
                            key={status}
                            type="button"
                            onClick={() => setStatusFilter(status)}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize transition cursor-pointer ${
                                statusFilter === status
                                    ? 'bg-slate-900 text-white'
                                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            {status}
                        </button>
                    ))}
                </div>
            </div>

            {filteredBookings.length === 0 ? (
                <div className="bg-white rounded-2xl shadow-sm p-12 text-center border border-slate-200">
                    <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <FaTicketAlt className="text-slate-400 text-2xl" />
                    </div>
                    <p className="text-lg font-bold text-slate-800 mb-1">No bookings found</p>
                    <p className="text-sm text-slate-500 mb-6">
                        {statusFilter === 'all' ? "You haven't booked any events yet." : `No ${statusFilter} bookings right now.`}
                    </p>
                    <Link to="/" className="inline-block bg-slate-900 hover:bg-indigo-600 text-white text-sm font-bold py-2.5 px-6 rounded-xl transition">
                        Explore Events
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredBookings.map((booking) => {
                        const requestedDate = booking.createdAt || booking.bookedAt;
                        const paymentLabel = (booking.paymentStatus || booking.paymentstatus || 'non-paid').replace(/[_-]/g, ' ');
                        return (
                            <div key={booking._id} className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition border border-slate-200 flex flex-col">
                                <div className="p-6 flex-grow">
                                    {booking.eventId ? (
                                        <>
                                            <div className="flex justify-between items-start gap-3 mb-4">
                                                <h3 className="text-base font-bold text-slate-900 leading-snug">{booking.eventId.title}</h3>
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
                                                                : 'bg-slate-100 text-slate-600'
                                                        }`}>
                                                            {paymentLabel}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="text-xs text-slate-500 space-y-1.5">
                                                <p><strong className="text-slate-700">Event Date:</strong> {booking.eventId.whenText || new Date(booking.eventId.date).toLocaleDateString()}</p>
                                                <p><strong className="text-slate-700">Amount:</strong> {booking.amount === 0 ? 'Free' : `₹${booking.amount}`}</p>
                                                <p><strong className="text-slate-700">Requested:</strong> {requestedDate ? new Date(requestedDate).toLocaleDateString() : 'N/A'}</p>
                                            </div>
                                        </>
                                    ) : (
                                        <p className="text-rose-500 italic text-sm">Event details unavailable (might have been deleted)</p>
                                    )}
                                </div>
                                <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
                                    {booking.eventId && booking.status !== 'cancelled' ? (
                                        <>
                                            <Link to={`/events/${booking.eventId._id}`} className="text-indigo-600 font-semibold text-xs hover:underline">
                                                View Event
                                            </Link>
                                            <button
                                                onClick={() => cancelBooking(booking._id)}
                                                className="text-rose-600 font-semibold text-xs hover:text-rose-800 transition flex items-center gap-1 cursor-pointer"
                                            >
                                                <FaTimesCircle /> Cancel
                                            </button>
                                        </>
                                    ) : (
                                        <div className="w-full text-center text-xs text-slate-400 italic">Booking Cancelled</div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default UserDashboard;