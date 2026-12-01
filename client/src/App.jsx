import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import Navbar from './components/navbar';
import Home from './pages/home';
import EventDetail from './pages/eventdetail';
import Login from './pages/login';
import Register from './pages/register';
import UserDashboard from './pages/userdashboard';
import AdminDashboard from './pages/admindashboard';
import PaymentSuccess from './pages/paymentsuccess';
import PaymentFailed from './pages/paymentfailed';
import { FaTicketAlt, FaShieldAlt, FaGlobe, FaEnvelope } from 'react-icons/fa';

function App() {
    return (
        <Router>
            <div className="min-h-screen bg-slate-50 flex flex-col">
                <Navbar />
                <main className="flex-grow w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/events/:id" element={<EventDetail />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        <Route path="/dashboard" element={<UserDashboard />} />
                        <Route path="/userdashboard" element={<Navigate to="/dashboard" replace />} />
                        <Route path="/admin" element={<AdminDashboard />} />
                        <Route path="/payment-success" element={<PaymentSuccess />} />
                        <Route path="/payment-failed" element={<PaymentFailed />} />
                        <Route
                            path="*"
                            element={
                                <div className="max-w-md mx-auto text-center py-24">
                                    <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 mb-2">Error 404</p>
                                    <h1 className="text-3xl font-extrabold text-slate-900 mb-3">Page not found</h1>
                                    <p className="text-slate-500 mb-6 text-sm">The page you are looking for does not exist or has been moved.</p>
                                    <Link to="/" className="inline-flex items-center px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition">
                                        Back to Events
                                    </Link>
                                </div>
                            }
                        />
                    </Routes>
                </main>
                <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 mt-16">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-slate-800/80">
                            <div className="md:col-span-2">
                                <div className="flex items-center gap-2.5 text-white mb-3">
                                    <span className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-sm">
                                        <FaTicketAlt className="text-white text-sm" />
                                    </span>
                                    <span className="text-lg font-extrabold tracking-tight">Eventora</span>
                                    <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                                        Enterprise
                                    </span>
                                </div>
                                <p className="text-sm text-slate-400 max-w-md leading-relaxed">
                                    Enterprise event discovery and booking infrastructure combining curated local experiences, live global IRL events, OTP-secured reservations, and real-time email notifications.
                                </p>
                            </div>
                            <div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-3">Platform</h4>
                                <ul className="space-y-2 text-sm">
                                    <li><Link to="/" className="hover:text-white transition">Explore Events</Link></li>
                                    <li><Link to="/dashboard" className="hover:text-white transition">My Bookings</Link></li>
                                    <li><Link to="/login" className="hover:text-white transition">Sign In</Link></li>
                                    <li><Link to="/register" className="hover:text-white transition">Create Account</Link></li>
                                </ul>
                            </div>
                            <div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-3">Security & Integrations</h4>
                                <ul className="space-y-2.5 text-sm">
                                    <li className="flex items-center gap-2"><FaShieldAlt className="text-indigo-400 text-xs" /> 2FA OTP Verification</li>
                                    <li className="flex items-center gap-2"><FaGlobe className="text-emerald-400 text-xs" /> SerpApi Live IRL Sync</li>
                                    <li className="flex items-center gap-2"><FaEnvelope className="text-sky-400 text-xs" /> Brevo Transactional Mail</li>
                                </ul>
                            </div>
                        </div>
                        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
                            <p>&copy; {new Date().getFullYear()} Eventora Platform. All rights reserved.</p>
                            <p>Built with MERN Stack • JWT Auth • SerpApi • Brevo</p>
                        </div>
                    </div>
                </footer>
            </div>
        </Router>
    );
}

export default App;