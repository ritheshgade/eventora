const User = require('../models/user');
const bcrypt = require('bcryptjs');
const OTP = require('../models/OTP');
const { sendOTPEmail } = require('../utils/email');
const jwt = require('jsonwebtoken');

const generatetoken = (id, role) => {
    return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

exports.registerUser = async (req, res) => {
    try {
        const username = req.body.username || req.body.name;
        const { email, password } = req.body;
        
        if (!username || !email || !password) {
            return res.status(400).json({ message: 'Name/username, email and password are required' });
        }
        
        let existingUser = await User.findOne({ $or: [{ email }, { username }] });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = await User.create({
            username,
            email,
            password: hashedPassword,
            role: 'User',
            isVerified: false
        });

        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        console.log(`Generated OTP for ${email}: ${otp}`);
        
        await OTP.deleteMany({ email, action: 'accountVerification' });
        await OTP.create({ email, otp, action: 'accountVerification' });
        
        const emailResult = await sendOTPEmail(email, otp, 'accountVerification');

        res.status(201).json({ 
            message: emailResult.sent
                ? 'User registered successfully. Please check your email for the OTP to verify your account.'
                : 'User registered. Email delivery is not configured yet—use the fallback OTP shown to verify.',
            email: newUser.email,
            emailSent: emailResult.sent,
            ...(emailResult.sent ? {} : { otp })
        });

    } catch (error) {
        console.error("REGISTER ERROR:", error);
        res.status(500).json({ message: 'Error registering user', error: error.message });
    }
};

exports.loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        let foundUser = await User.findOne({ email });
        
        if (!foundUser) {
            return res.status(400).json({ message: 'User not found please sign up first' });
        }
        
        const isMatch = await bcrypt.compare(password, foundUser.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }
        
        if (!foundUser.isVerified && foundUser.role === 'User') {
            const otp = Math.floor(100000 + Math.random() * 900000).toString();
            console.log(`Generated Login OTP for ${email}: ${otp}`);
            
            await OTP.deleteMany({ email, action: 'accountVerification' });
            await OTP.create({ email, otp, action: 'accountVerification' });
            
            const emailResult = await sendOTPEmail(email, otp, 'accountVerification');

            return res.status(400).json({ 
                message: emailResult.sent
                    ? 'Account not verified. A new OTP has been sent to your email.'
                    : 'Account not verified. Email delivery is not configured yet—use the fallback OTP.',
                needsVerification: true,
                emailSent: emailResult.sent,
                ...(emailResult.sent ? {} : { otp })
            });
        }
        
        const token = generatetoken(foundUser._id, foundUser.role);
        res.json({ 
            message: 'Login successful',
            _id: foundUser._id,
            name: foundUser.username,
            username: foundUser.username,
            email: foundUser.email,
            role: foundUser.role,
            token: token 
        });
    } catch (error) {
        console.error("LOGIN ERROR:", error);
        res.status(500).json({ message: 'Server error during login', error: error.message });
    }
};

exports.verifyotp = async (req, res) => {
    try {
        const { email, otp } = req.body;
        
        if (!email || !otp) {
            return res.status(400).json({ message: 'Email and OTP are required' });
        }

        const cleanOtp = String(otp).trim();
        console.log(`Verifying OTP for ${email}: Received '${cleanOtp}'`);

        const otpRecord = await OTP.findOne({ 
            email, 
            otp: cleanOtp, 
            action: 'accountVerification' 
        }).sort({ createdAt: -1 });
        
        if (!otpRecord) {
            return res.status(400).json({ message: 'Invalid OTP' });
        }
        
        const tenMinutes = 10 * 60 * 1000;
        if (otpRecord.createdAt && (Date.now() - new Date(otpRecord.createdAt).getTime() > tenMinutes)) {
            await OTP.deleteOne({ _id: otpRecord._id });
            return res.status(400).json({ message: 'OTP has expired. Please request a new one.' });
        }
        
        // Fixed: replaced { new: true } with { returnDocument: 'after' } to clear Mongoose warning
        const updatedUser = await User.findOneAndUpdate(
            { email }, 
            { isVerified: true }, 
            { returnDocument: 'after' }
        );

        if (!updatedUser) {
            return res.status(404).json({ message: 'User not found' });
        }

        await OTP.deleteMany({ email, action: 'accountVerification' });
        
        const token = generatetoken(updatedUser._id, updatedUser.role);

        res.json({ 
            message: 'Account verified successfully. You can now log in.',
            _id: updatedUser._id,
            name: updatedUser.username,
            username: updatedUser.username,
            email: updatedUser.email,
            role: updatedUser.role,
            token: token
        });
    } catch (error) {
        console.error("OTP VERIFY ERROR:", error);
        res.status(500).json({ message: 'Server error during OTP verification', error: error.message });
    }
};