import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/axios';
import {
    FaCalendarAlt,
    FaMapMarkerAlt,
    FaSearch,
    FaRegClock,
    FaTicketAlt,
    FaShieldAlt,
    FaGlobe,
    FaArrowRight,
    FaEnvelope
} from 'react-icons/fa';

const CATEGORIES = ['All', 'Technology', 'Music', 'Business', 'Art', 'Sports', 'IRL Event'];

const Home = () => {
    const [events, setEvents] = useState([]);
    const [search, setSearch] = useState('');
    const [locationQuery, setLocationQuery] = useState('');
    const [sourceFilter, setSourceFilter] = useState('all');
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [loading, setLoading] = useState(true);
    const [irlLoading, setIrlLoading] = useState(false);
    const [irlNotice, setIrlNotice] = useState('');
    const [irlError, setIrlError] = useState('');

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            fetchEvents();
        }, 400);
        return () => clearTimeout(timeoutId);
    }, [search, sourceFilter]);

    const fetchEvents = async () => {
        try {
            const { data } = await api.get('/events', {
                params: {
                    search: search || undefined,
                    source: sourceFilter,
                    location: locationQuery || undefined,
                    includeIrl: sourceFilter !== 'local' ? 'true' : 'false'
                }
            });
            setEvents(data);
        } catch (error) {
            console.error('Error fetching events:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDiscoverIrl = async (e) => {
        e.preventDefault();
        setIrlLoading(true);
        setIrlError('');
        setIrlNotice('');

        try {
            const { data } = await api.get('/events/irl', {
                params: {
                    search: search || undefined,
                    location: locationQuery || undefined
                }
            });
            setIrlNotice(`Synced ${data.events.length} live IRL events for "${data.query}"${data.cached ? ' (cached)' : ''}.`);
            if (sourceFilter === 'local') {
                setSourceFilter('all');
            } else {
                await fetchEvents();
            }
        } catch (error) {
            setIrlError(error.response?.data?.message || 'Unable to fetch live IRL events.');
        } finally {
            setIrlLoading(false);
        }
    };

    const filteredEvents = useMemo(() => {
        if (selectedCategory === 'All') return events;
        return events.filter(
            (evt) => (evt.category || '').toLowerCase() === selectedCategory.toLowerCase()
        );
    }, [events, selectedCategory]);

    return (
        <div className="flex flex-col">
            {/* Enterprise Hero */}
            <section className="relative bg-slate-950 text-white rounded-3xl overflow-hidden mb-10 shadow-xl border border-slate-800">
                <div className="absolute inset-0 opacity-25 bg-[url('https://images.unsplash.com/photo-1459749411175-04bf5292ceea?q=80&w=3000&auto=format&fit=crop')] bg-cover bg-center"></div>
                <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-950/90 to-indigo-950/80"></div>

                <div className="relative px-6 py-14 md:px-14 md:py-20 text-center flex flex-col items-center z-10">
                    <div className="inline-flex items-center gap-2 bg-indigo-500/15 text-indigo-200 backdrop-blur-md px-4 py-1.5 rounded-full text-xs font-semibold tracking-wider uppercase mb-6 border border-indigo-400/25">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                        Live IRL + Platform Event Network
                    </div>

                    <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold mb-5 leading-[1.1] tracking-tight max-w-4xl">
                        Discover &amp; Book{' '}
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-sky-200 to-emerald-300">
                            Extraordinary Events
                        </span>{' '}
                        Worldwide
                    </h1>
                    <p className="text-slate-300 text-base md:text-lg mb-9 max-w-2xl mx-auto leading-relaxed">
                        Browse curated conferences, live concerts, and real-world IRL gatherings powered by SerpApi, backed by OTP-verified reservations and instant Brevo email updates.
                    </p>

                    <form
                        onSubmit={handleDiscoverIrl}
                        className="w-full max-w-3xl mx-auto bg-white/10 backdrop-blur-md p-2 rounded-2xl border border-white/15 flex flex-col md:flex-row gap-2 shadow-2xl"
                    >
                        <div className="relative flex-1 flex items-center">
                            <FaSearch className="absolute left-4 text-slate-400 text-sm" />
                            <input
                                type="text"
                                placeholder="Search events, topics, or venues..."
                                className="w-full pl-11 pr-4 py-3.5 rounded-xl text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-slate-400 font-medium"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                        <div className="relative md:w-52 flex items-center">
                            <FaMapMarkerAlt className="absolute left-4 text-slate-400 text-sm" />
                            <input
                                type="text"
                                placeholder="City (e.g. Hyderabad)"
                                className="w-full pl-10 pr-4 py-3.5 rounded-xl text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-slate-400 font-medium"
                                value={locationQuery}
                                onChange={(e) => setLocationQuery(e.target.value)}
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={irlLoading}
                            className="px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white font-semibold text-sm transition flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-sm"
                        >
                            <FaGlobe />
                            {irlLoading ? 'Syncing IRL...' : 'Find IRL Events'}
                        </button>
                    </form>

                    <div className="mt-7 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-300 font-medium">
                        <span className="inline-flex items-center gap-1.5"><FaShieldAlt className="text-indigo-400" /> 2FA OTP Secured</span>
                        <span className="inline-flex items-center gap-1.5"><FaEnvelope className="text-sky-400" /> Instant Brevo Emails</span>
                        <span className="inline-flex items-center gap-1.5"><FaGlobe className="text-emerald-400" /> Real-Time IRL Discovery</span>
                    </div>
                </div>
            </section>

            {/* Enterprise Feature Highlights */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-12">
                <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-lg shrink-0">
                        <FaRegClock />
                    </div>
                    <div>
                        <h3 className="text-base font-bold text-slate-900 mb-1">Instant Seat Allocation</h3>
                        <p className="text-slate-500 text-sm leading-relaxed">Real-time seat tracking across both platform-hosted and synced IRL events.</p>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-lg shrink-0">
                        <FaTicketAlt />
                    </div>
                    <div>
                        <h3 className="text-base font-bold text-slate-900 mb-1">Unified Booking Dashboard</h3>
                        <p className="text-slate-500 text-sm leading-relaxed">Track pending requests, confirmed passes, and cancellations in one place.</p>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center text-lg shrink-0">
                        <FaShieldAlt />
                    </div>
                    <div>
                        <h3 className="text-base font-bold text-slate-900 mb-1">Verified OTP &amp; Alerts</h3>
                        <p className="text-slate-500 text-sm leading-relaxed">Every reservation is verified via email OTP and confirmed by admin review.</p>
                    </div>
                </div>
            </section>

            {/* Filter Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5 pb-4 border-b border-slate-200">
                <div>
                    <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Upcoming Events</h2>
                    <p className="text-sm text-slate-500 mt-0.5">{filteredEvents.length} events available</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {[
                        { id: 'all', label: 'All Events' },
                        { id: 'local', label: 'Platform Events' },
                        { id: 'serpapi', label: 'Live IRL (SerpApi)' }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setSourceFilter(tab.id)}
                            className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                                sourceFilter === tab.id
                                    ? 'bg-slate-900 text-white shadow-sm'
                                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-2 mb-6">
                {CATEGORIES.map((category) => (
                    <button
                        key={category}
                        type="button"
                        onClick={() => setSelectedCategory(category)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                            selectedCategory === category
                                ? 'bg-indigo-600 text-white shadow-sm'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                    >
                        {category}
                    </button>
                ))}
            </div>

            {irlNotice && (
                <div className="mb-6 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm font-medium">
                    {irlNotice}
                </div>
            )}
            {irlError && (
                <div className="mb-6 bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl text-sm font-medium">
                    {irlError}
                </div>
            )}

            {/* Events Grid */}
            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                        <div key={n} className="bg-white rounded-2xl border border-slate-200 overflow-hidden animate-pulse">
                            <div className="h-48 bg-slate-200"></div>
                            <div className="p-6 space-y-3">
                                <div className="h-3 bg-slate-200 rounded w-20"></div>
                                <div className="h-5 bg-slate-200 rounded w-3/4"></div>
                                <div className="h-4 bg-slate-200 rounded w-1/2"></div>
                                <div className="h-10 bg-slate-200 rounded-xl mt-4"></div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : filteredEvents.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 py-16 px-6 text-center">
                    <p className="text-lg font-bold text-slate-800 mb-1">No matching events found</p>
                    <p className="text-sm text-slate-500 mb-5">Try clearing your category filter or searching for live IRL events in a city above.</p>
                    {selectedCategory !== 'All' && (
                        <button
                            type="button"
                            onClick={() => setSelectedCategory('All')}
                            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition cursor-pointer"
                        >
                            Reset Category Filter
                        </button>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredEvents.map((event) => {
                        const seatPct = event.totalSeats > 0 ? Math.min(100, Math.max(0, (event.availableSeats / event.totalSeats) * 100)) : 0;
                        return (
                            <article
                                key={event._id}
                                className="group bg-white rounded-2xl overflow-hidden border border-slate-200/80 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition duration-200 flex flex-col"
                            >
                                <div className="h-48 bg-slate-200 overflow-hidden relative">
                                    {event.image ? (
                                        <img
                                            src={event.image}
                                            alt={event.title}
                                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-500 font-bold text-xl">
                                            {event.category || 'Event'}
                                        </div>
                                    )}
                                    {event.source === 'serpapi' && (
                                        <span className="absolute top-3 left-3 bg-emerald-600/95 text-white px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase shadow-sm inline-flex items-center gap-1">
                                            <FaGlobe className="text-[10px]" /> Live IRL
                                        </span>
                                    )}
                                    <span className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold shadow-sm border border-slate-100">
                                        {event.ticketPrice === 0 ? (
                                            <span className="text-emerald-600">FREE</span>
                                        ) : (
                                            <span className="text-slate-900">₹{event.ticketPrice}</span>
                                        )}
                                    </span>
                                </div>

                                <div className="p-6 flex-grow flex flex-col">
                                    <div className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider mb-1.5">
                                        {event.category}
                                    </div>
                                    <h3 className="text-lg font-bold text-slate-900 mb-3 line-clamp-2 leading-snug">
                                        {event.title}
                                    </h3>

                                    <div className="flex flex-col gap-2 mb-5 text-slate-600 text-xs">
                                        <div className="flex items-center gap-2">
                                            <FaCalendarAlt className="text-slate-400 shrink-0" />
                                            <span>
                                                {event.whenText ||
                                                    new Date(event.date).toLocaleDateString(undefined, {
                                                        weekday: 'short',
                                                        year: 'numeric',
                                                        month: 'short',
                                                        day: 'numeric'
                                                    })}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <FaMapMarkerAlt className="text-slate-400 shrink-0" />
                                            <span className="line-clamp-1">{event.location}</span>
                                        </div>
                                    </div>

                                    <div className="mt-auto">
                                        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5 font-medium">
                                            <span>Seat Availability</span>
                                            <span>{event.availableSeats} / {event.totalSeats}</span>
                                        </div>
                                        <div className="w-full bg-slate-100 rounded-full h-1.5 mb-4 overflow-hidden">
                                            <div
                                                className="bg-indigo-600 h-1.5 rounded-full transition-all"
                                                style={{ width: `${seatPct}%` }}
                                            ></div>
                                        </div>
                                        <Link
                                            to={`/events/${event._id}`}
                                            className="w-full inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-indigo-600 text-white text-sm font-semibold py-2.5 px-4 rounded-xl transition"
                                        >
                                            View Details &amp; Book <FaArrowRight className="text-xs" />
                                        </Link>
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default Home;