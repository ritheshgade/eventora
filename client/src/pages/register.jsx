import React, { useState, useContext } from 'react';
import { authContext } from '../context/authContext';
import { useNavigate, Link } from 'react-router-dom';
import { FaShieldAlt, FaEye, FaEyeSlash, FaUserPlus } from 'react-icons/fa';

const Register = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [otp, setOtp] = useState('');
    const [showOTP, setShowOTP] = useState(false);
    const [error, setError] = useState('');
    const [info, setInfo] = useState('');
    const [loading, setLoading] = useState(false);

    const { register, verifyOTP } = useContext(authContext);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setInfo('');
        try {
            if (!showOTP) {
                const data = await register(name, email, password);
                setShowOTP(true);
                if (data?.otp) {
                    setOtp(data.otp);
                    setInfo(`Email service not configured — Dev OTP: ${data.otp}`);
                } else {
                    setInfo(data?.message || 'An OTP has been sent to your email. Please verify your account.');
                }
            } else {
                await verifyOTP(email, otp);
                navigate('/dashboard');
            }
        } catch (err) {
            setError(err?.message || err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-md mx-auto my-12 bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
            <div className="text-center mb-8">
                <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mx-auto mb-4 shadow-sm">
                    <FaUserPlus className="text-lg" />
                </div>
                <h2 className="text-2xl font-extrabold text-slate-900 mb-1">Create Your Account</h2>
                <p className="text-sm text-slate-500">Join Eventora to discover &amp; book live events</p>
            </div>

            {error && (
                <div className="bg-rose-50 text-rose-700 p-3.5 rounded-xl mb-5 text-sm font-medium text-center border border-rose-200">
                    {error}
                </div>
            )}
            {info && (
                <div className="bg-emerald-50 text-emerald-800 p-3.5 rounded-xl mb-5 text-sm font-medium text-center border border-emerald-200">
                    {info}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
                {!showOTP ? (
                    <>
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                                Full Name
                            </label>
                            <input
                                type="text"
                                required
                                placeholder="Jane Doe"
                                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                                Email Address
                            </label>
                            <input
                                type="email"
                                required
                                placeholder="you@company.com"
                                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                                Password
                            </label>
                            <div className="relative">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    required
                                    minLength={6}
                                    placeholder="Minimum 6 characters"
                                    className="w-full px-4 py-3 pr-11 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                                    aria-label="Toggle password visibility"
                                >
                                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                            Verification Code (OTP)
                        </label>
                        <input
                            type="text"
                            required
                            placeholder="6-digit code"
                            className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition font-bold tracking-widest text-center text-lg"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            maxLength="6"
                        />
                    </div>
                )}

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-slate-900 hover:bg-indigo-600 disabled:bg-slate-400 text-white text-sm font-bold py-3.5 rounded-xl transition shadow-sm cursor-pointer"
                >
                    {loading ? 'Processing...' : showOTP ? 'Verify & Complete Sign Up' : 'Create Account'}
                </button>
            </form>

            {!showOTP && (
                <div className="mt-6 pt-6 border-t border-slate-100 text-center space-y-3">
                    <p className="text-sm text-slate-600">
                        Already have an account?{' '}
                        <Link to="/login" className="text-indigo-600 font-semibold hover:underline">
                            Sign in
                        </Link>
                    </p>
                    <p className="text-xs text-slate-400 inline-flex items-center gap-1.5">
                        <FaShieldAlt className="text-indigo-500" /> Email verification required via Brevo OTP
                    </p>
                </div>
            )}
        </div>
    );
};

export default Register;