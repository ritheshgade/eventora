import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../utils/axios';
import { authContext } from '../context/authContext';
import {
    FaCalendarAlt,
    FaMapMarkerAlt,
    FaChair,
    FaMoneyBillWave,
    FaGlobe,
    FaExternalLinkAlt,
    FaEnvelope,
    FaArrowLeft,
    FaShieldAlt
} from 'react-icons/fa';

const EventDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useContext(authContext);
    const [event, setEvent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [bookingLoading, setBookingLoading] = useState(false);
    const [notifyLoading, setNotifyLoading] = useState(false);
    const [otp, setOtp] = useState('');
    const [showOTP, setShowOTP] = useState(false);
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');
    const [notifyMsg, setNotifyMsg] = useState('');
    const [notifyError, setNotifyError] = useState('');

    useEffect(() => {
        const fetchEvent = async () => {
            try {
                const { data } = await api.get(`/events/${id}`);
                setEvent(data);
            } catch (err) {
                setError('Failed to load event details.');
            } finally {
                setLoading(false);
            }
        };
        fetchEvent();
    }, [id]);

    const handleNotifyMe = async () => {
        if (!user) {
            navigate('/login');
            return;
        }
        setNotifyLoading(true);
        setNotifyMsg('');
        setNotifyError('');

        try {
            const { data } = await api.post(`/events/${event._id}/notify`);
            setNotifyMsg(data.message || 'Event notification sent to your email.');
        } catch (err) {
            setNotifyError(err.response?.data?.message || 'Failed to send email notification.');
        } finally {
            setNotifyLoading(false);
        }
    };

    const handleBooking = async () => {
        if (!user) {
            navigate('/login');
            return;
        }
        setBookingLoading(true);
        setError('');
        setSuccessMsg('');

        try {
            if (!showOTP) {
                const { data } = await api.post('/bookings/send-otp', { eventId: event._id });
                setShowOTP(true);
                if (data?.otp) {
                    setOtp(data.otp);
                    setSuccessMsg(`Email not configured — Dev OTP: ${data.otp}`);
                } else {
                    setSuccessMsg(data?.message || 'OTP sent to your email. Please verify to confirm booking.');
                }
            } else {
                await api.post('/bookings', { eventId: event._id, otp });
                setSuccessMsg('Booking requested! Awaiting admin confirmation.');
                setShowOTP(false);
                setEvent({ ...event, availableSeats: Math.max(0, event.availableSeats - 1) });
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Booking failed');
        } finally {
            setBookingLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="max-w-5xl mx-auto bg-white rounded-3xl border border-slate-200 overflow-hidden animate-pulse">
                <div className="h-80 bg-slate-200"></div>
                <div className="p-8 space-y-4">
                    <div className="h-6 bg-slate-200 rounded w-1/3"></div>
                    <div className="h-10 bg-slate-200 rounded w-2/3"></div>
                    <div className="h-24 bg-slate-200 rounded w-full"></div>
                </div>
            </div>
        );
    }

    if (error && !event) {
        return (
            <div className="max-w-lg mx-auto text-center py-20 bg-white rounded-2xl border border-slate-200 p-8">
                <p className="text-lg font-bold text-rose-600 mb-4">{error || 'Event not found'}</p>
                <Link to="/" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold">
                    <FaArrowLeft className="text-xs" /> Back to Events
                </Link>
            </div>
        );
    }

    const isSoldOut = event.availableSeats <= 0;

    return (
        <div className="max-w-5xl mx-auto">
            <div className="mb-5">
                <Link
                    to="/"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition"
                >
                    <FaArrowLeft className="text-xs" /> Back to All Events
                </Link>
            </div>

            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="relative h-72 sm:h-96 bg-slate-900">
                    {event.image ? (
                        <img src={event.image} alt={event.title} className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-white/40 text-5xl font-black uppercase tracking-widest">
                            {event.category}
                        </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent"></div>
                    <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-center gap-2">
                        <span className="bg-white/95 text-slate-900 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                            {event.category}
                        </span>
                        {event.source === 'serpapi' && (
                            <span className="inline-flex items-center gap-1.5 bg-emerald-500 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-sm">
                                <FaGlobe className="text-[11px]" /> Live IRL Event
                            </span>
                        )}
                    </div>
                </div>

                <div className="p-6 sm:p-10">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                        {/* Left Column */}
                        <div className="lg:col-span-2">
                            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-4">
                                {event.title}
                            </h1>
                            <p className="text-slate-600 text-base sm:text-lg leading-relaxed mb-8">
                                {event.description}
                            </p>

                            {event.source === 'serpapi' && (event.externalUrl || event.ticketInfo?.length > 0) && (
                                <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 mb-6">
                                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-3">
                                        External IRL Event Links
                                    </p>
                                    <div className="flex flex-wrap gap-2.5">
                                        {event.externalUrl && (
                                            <a
                                                href={event.externalUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-900 bg-white border border-emerald-200 px-3.5 py-2 rounded-xl hover:bg-emerald-100 transition"
                                            >
                                                Official Page <FaExternalLinkAlt className="text-xs" />
                                            </a>
                                        )}
                                        {event.ticketInfo?.map((ticket, idx) => (
                                            <a
                                                key={idx}
                                                href={ticket.link}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800 bg-white border border-slate-200 px-3.5 py-2 rounded-xl hover:bg-slate-100 transition"
                                            >
                                                {ticket.source} <FaExternalLinkAlt className="text-xs" />
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Right Column: Booking Sidebar */}
                        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-sm lg:sticky lg:top-24">
                            <div className="flex items-center justify-between mb-5">
                                <h3 className="text-lg font-extrabold text-slate-900">Reserve Seat</h3>
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full">
                                    <FaShieldAlt /> 2FA OTP
                                </span>
                            </div>

                            <div className="space-y-4 mb-6">
                                <div className="flex items-center gap-3.5 text-slate-700">
                                    <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-indigo-600 shrink-0">
                                        <FaMoneyBillWave />
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Ticket Price</p>
                                        <p className="font-bold text-slate-900 text-base">
                                            {event.ticketPrice === 0 ? <span className="text-emerald-600">Free</span> : `₹${event.ticketPrice}`}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3.5 text-slate-700">
                                    <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-indigo-600 shrink-0">
                                        <FaChair />
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Availability</p>
                                        <p className="font-bold text-slate-900 text-sm">
                                            <span className={event.availableSeats < 10 ? 'text-amber-600' : ''}>{event.availableSeats}</span> / {event.totalSeats} seats
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3.5 text-slate-700">
                                    <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-indigo-600 shrink-0">
                                        <FaCalendarAlt />
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Date &amp; Time</p>
                                        <p className="font-bold text-slate-900 text-sm">{event.whenText || new Date(event.date).toLocaleDateString()}</p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3.5 text-slate-700">
                                    <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-indigo-600 shrink-0">
                                        <FaMapMarkerAlt />
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Location</p>
                                        <p className="font-bold text-slate-900 text-sm">{event.location}</p>
                                    </div>
                                </div>
                            </div>

                            {showOTP && (
                                <div className="mb-4">
                                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                                        Enter 6-Digit OTP
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="000000"
                                        className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition font-bold tracking-widest text-center text-lg"
                                        value={otp}
                                        onChange={(e) => setOtp(e.target.value)}
                                        maxLength="6"
                                    />
                                </div>
                            )}

                            <button
                                onClick={handleBooking}
                                disabled={isSoldOut || bookingLoading || (showOTP && !otp)}
                                className={`w-full py-3.5 px-5 rounded-xl font-bold text-sm transition shadow-sm cursor-pointer ${
                                    isSoldOut || (successMsg && !showOTP)
                                        ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                                        : 'bg-slate-900 hover:bg-indigo-600 text-white'
                                }`}
                            >
                                {bookingLoading
                                    ? 'Processing...'
                                    : showOTP
                                        ? 'Verify OTP & Confirm'
                                        : successMsg && !showOTP
                                            ? 'Request Submitted'
                                            : isSoldOut
                                                ? 'Sold Out'
                                                : 'Confirm Registration'}
                            </button>

                            <button
                                type="button"
                                onClick={handleNotifyMe}
                                disabled={notifyLoading}
                                className="w-full mt-2.5 py-2.5 px-4 rounded-xl font-semibold text-xs border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 transition flex items-center justify-center gap-2 cursor-pointer"
                            >
                                <FaEnvelope />
                                {notifyLoading ? 'Sending Email...' : 'Email Me Event Details'}
                            </button>

                            {error && <p className="text-rose-700 mt-3 text-center text-xs font-semibold bg-rose-50 border border-rose-200 p-2.5 rounded-xl">{error}</p>}
                            {successMsg && <p className="text-emerald-700 mt-3 text-center text-xs font-semibold bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl">{successMsg}</p>}
                            {notifyError && <p className="text-amber-800 mt-2.5 text-center text-xs font-semibold bg-amber-50 border border-amber-200 p-2.5 rounded-xl">{notifyError}</p>}
                            {notifyMsg && <p className="text-emerald-700 mt-2.5 text-center text-xs font-semibold bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl">{notifyMsg}</p>}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EventDetail;