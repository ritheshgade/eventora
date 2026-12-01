import React, { useContext, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { authContext } from '../context/authContext.jsx';
import { FaTicketAlt, FaBars, FaTimes, FaSignOutAlt, FaShieldAlt } from 'react-icons/fa';

const Navbar = () => {
    const { user, logout } = useContext(authContext);
    const navigate = useNavigate();
    const [mobileOpen, setMobileOpen] = useState(false);

    const handleLogout = () => {
        logout();
        setMobileOpen(false);
        navigate('/login');
    };

    const displayName = user?.name || user?.username || 'User';
    const initial = displayName.charAt(0).toUpperCase();

    const navLinkClass = ({ isActive }) =>
        `px-3 py-2 rounded-lg text-sm font-medium transition ${
            isActive
                ? 'bg-slate-800 text-white'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
        }`;

    return (
        <nav className="sticky top-0 z-50 bg-slate-950/95 backdrop-blur-md border-b border-slate-800/80 shadow-sm">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* Brand */}
                    <Link to="/" className="flex items-center gap-2.5 group" onClick={() => setMobileOpen(false)}>
                        <span className="w-9 h-9 rounded-xl bg-indigo-600 group-hover:bg-indigo-500 transition flex items-center justify-center shadow-sm">
                            <FaTicketAlt className="text-white text-sm" />
                        </span>
                        <div className="flex items-center gap-2">
                            <span className="text-white font-extrabold text-lg tracking-tight">Eventora</span>
                            <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                                Live
                            </span>
                        </div>
                    </Link>

                    {/* Desktop Navigation */}
                    <div className="hidden md:flex items-center gap-2">
                        <NavLink to="/" end className={navLinkClass}>
                            Explore Events
                        </NavLink>
                        {user && (
                            <NavLink to="/dashboard" className={navLinkClass}>
                                My Bookings
                            </NavLink>
                        )}
                        {user?.role === 'admin' && (
                            <NavLink to="/admin" className={navLinkClass}>
                                <span className="inline-flex items-center gap-1.5">
                                    <FaShieldAlt className="text-indigo-400 text-xs" /> Admin Console
                                </span>
                            </NavLink>
                        )}
                    </div>

                    {/* Desktop Actions */}
                    <div className="hidden md:flex items-center gap-3">
                        {user ? (
                            <>
                                <div className="flex items-center gap-2.5 pl-2 pr-3 py-1 rounded-full bg-slate-900 border border-slate-800">
                                    <span className="w-7 h-7 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                                        {initial}
                                    </span>
                                    <div className="text-left leading-tight">
                                        <p className="text-xs font-semibold text-white">{displayName}</p>
                                        <p className="text-[10px] uppercase tracking-wider text-slate-400">{user.role}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={handleLogout}
                                    className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white text-xs font-semibold py-2 px-3.5 rounded-lg border border-slate-700 hover:border-rose-500 transition cursor-pointer"
                                >
                                    <FaSignOutAlt /> Logout
                                </button>
                            </>
                        ) : (
                            <>
                                <Link
                                    to="/login"
                                    className="text-slate-300 hover:text-white text-sm font-semibold px-3.5 py-2 rounded-lg hover:bg-slate-800/60 transition"
                                >
                                    Sign In
                                </Link>
                                <Link
                                    to="/register"
                                    className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold py-2 px-4 rounded-lg shadow-sm transition"
                                >
                                    Get Started
                                </Link>
                            </>
                        )}
                    </div>

                    {/* Mobile menu button */}
                    <button
                        type="button"
                        onClick={() => setMobileOpen(!mobileOpen)}
                        className="md:hidden text-slate-300 hover:text-white p-2 rounded-lg hover:bg-slate-800"
                        aria-label="Toggle navigation"
                    >
                        {mobileOpen ? <FaTimes className="text-lg" /> : <FaBars className="text-lg" />}
                    </button>
                </div>
            </div>

            {/* Mobile Drawer */}
            {mobileOpen && (
                <div className="md:hidden border-t border-slate-800 bg-slate-950 px-4 py-4 space-y-2">
                    <NavLink to="/" end className={navLinkClass} onClick={() => setMobileOpen(false)}>
                        <span className="block">Explore Events</span>
                    </NavLink>
                    {user ? (
                        <>
                            <NavLink to="/dashboard" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                                <span className="block">My Bookings</span>
                            </NavLink>
                            {user.role === 'admin' && (
                                <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                                    <span className="block">Admin Console</span>
                                </NavLink>
                            )}
                            <div className="pt-3 mt-3 border-t border-slate-800 flex items-center justify-between">
                                <div className="flex items-center gap-2.5">
                                    <span className="w-8 h-8 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                                        {initial}
                                    </span>
                                    <div>
                                        <p className="text-sm font-semibold text-white">{displayName}</p>
                                        <p className="text-[11px] uppercase text-slate-400">{user.role}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={handleLogout}
                                    className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold py-2 px-3 rounded-lg"
                                >
                                    Logout
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className="pt-2 flex flex-col gap-2">
                            <Link
                                to="/login"
                                onClick={() => setMobileOpen(false)}
                                className="w-full text-center text-slate-200 bg-slate-800 py-2.5 rounded-lg text-sm font-semibold"
                            >
                                Sign In
                            </Link>
                            <Link
                                to="/register"
                                onClick={() => setMobileOpen(false)}
                                className="w-full text-center bg-indigo-600 text-white py-2.5 rounded-lg text-sm font-semibold"
                            >
                                Get Started
                            </Link>
                        </div>
                    )}
                </div>
            )}
        </nav>
    );
};

export default Navbar;