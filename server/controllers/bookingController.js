const Booking = require("../models/Booking");
const OTP = require("../models/OTP");
const Event = require("../models/Event");
const {
    sendOTPEmail,
    sendBookingRequestEmail,
    sendBookingEmail,
    sendBookingCancelledEmail
} = require("../utils/email");

const generateOtp = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

// 1. Send Booking OTP
exports.sendBookingOTP = async (req, res) => {
    try {
        const otp = generateOtp();
        console.log(`Generated Booking OTP for ${req.user.email}: ${otp}`);

        await OTP.deleteMany({
            email: req.user.email,
            action: 'eventbooking'
        });

        // Save OTP in MongoDB
        await OTP.create({
            email: req.user.email,
            otp,
            action: 'eventbooking'
        });

        let eventTitle = '';
        if (req.body?.eventId) {
            const event = await Event.findById(req.body.eventId).select('title');
            eventTitle = event?.title || '';
        }

        // Send OTP through Brevo / configured email provider
        const emailResult = await sendOTPEmail(req.user.email, otp, "eventbooking", { eventTitle });

        res.json({
            message: emailResult.sent
                ? "OTP sent to your email. Please check your inbox and verify to complete the booking."
                : "OTP generated, but email delivery is not configured yet. Configure BREVO_API_KEY in server/.env.",
            emailSent: emailResult.sent,
            ...(emailResult.sent ? {} : { otp })
        });
    } catch (error) {
        console.error("SEND BOOKING OTP ERROR:", error);
        res.status(500).json({ message: "Failed to send booking OTP", error: error.message });
    }
};

// 2. Verify OTP and Book Event
exports.bookEvent = async (req, res) => {
    try {
        const { eventId, otp } = req.body;

        if (!eventId) {
            return res.status(400).json({ message: "Event ID is required" });
        }

        if (!otp) {
            return res.status(400).json({ message: "OTP is required" });
        }

        const cleanOtp = String(otp).trim();

        const otpRecord = await OTP.findOne({
            email: req.user.email,
            otp: cleanOtp,
            action: 'eventbooking'
        }).sort({ createdAt: -1 });

        if (!otpRecord || (otpRecord.createdAt && Date.now() - new Date(otpRecord.createdAt).getTime() > 300000)) {
            return res.status(400).json({
                message: "Invalid or expired OTP"
            });
        }

        const event = await Event.findById(eventId);

        if (!event) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        if (event.availableSeats <= 0) {
            return res.status(400).json({
                message: "No available seats for this event"
            });
        }

        const existingBooking = await Booking.findOne({
            userId: req.user._id,
            eventId: eventId,
            status: { $ne: 'cancelled' }
        });

        if (existingBooking) {
            return res.status(400).json({
                message: "You have already booked this event"
            });
        }

        const bookingAmount = event.price ?? event.ticketPrice ?? 0;

        const booking = await Booking.create({
            userId: req.user._id,
            eventId,
            amount: bookingAmount,
            status: 'pending',
            paymentstatus: 'non-paid'
        });

        await OTP.deleteMany({
            email: req.user.email,
            action: 'eventbooking'
        });

        await sendBookingRequestEmail(
            req.user.email,
            req.user.name || req.user.username || 'User',
            event.title,
            {
                date: event.whenText || new Date(event.date).toDateString(),
                location: event.location,
                amount: bookingAmount
            }
        );

        res.status(201).json({
            message: "Booking created successfully.",
            bookingId: booking._id
        });
    } catch (error) {
        console.error("BOOK EVENT ERROR:", error);
        res.status(500).json({ message: "Booking failed", error: error.message });
    }
};

// 3. Admin Confirms Booking
exports.confirmBooking = async (req, res) => {
    try {
        const rawPaymentStatus = req.body.paymentStatus || req.body.paymentstatus || 'paid';
        const paymentStatus = rawPaymentStatus === 'not_paid' ? 'non-paid' : rawPaymentStatus;

        if (!['paid', 'non-paid'].includes(paymentStatus)) {
            return res.status(400).json({
                message: "Invalid payment status"
            });
        }

        const booking = await Booking.findById(req.params.id)
            .populate('eventId')
            .populate('userId', 'email name username');

        if (!booking) {
            return res.status(404).json({
                message: "Booking not found"
            });
        }

        if (booking.status === 'confirmed') {
            return res.status(400).json({
                message: "Booking is already confirmed"
            });
        }

        if (booking.status === 'cancelled') {
            return res.status(400).json({
                message: "Cannot confirm a cancelled booking"
            });
        }

        const event = booking.eventId;

        if (!event) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        if (event.availableSeats <= 0) {
            return res.status(400).json({
                message: "No available seats for this event"
            });
        }

        booking.status = 'confirmed';
        booking.paymentstatus = paymentStatus;

        await booking.save();

        event.availableSeats -= 1;
        await event.save();

        // Send confirmation email to the actual booking user
        if (booking.userId && booking.userId.email) {
            await sendBookingEmail(
                booking.userId.email,
                booking.userId.name || booking.userId.username || 'User',
                event.title,
                {
                    date: event.whenText || new Date(event.date).toDateString(),
                    location: event.location,
                    paymentStatus
                }
            );
        }

        res.json({
            message: "Booking confirmed successfully",
            booking
        });
    } catch (error) {
        console.error("CONFIRM BOOKING ERROR:", error);
        res.status(500).json({ message: "Failed to confirm booking", error: error.message });
    }
};

// 4. Get Logged-in User Bookings (or all bookings if admin)
exports.getMyBookings = async (req, res) => {
    try {
        const query = req.user.role === 'admin' ? {} : { userId: req.user._id };
        const bookings = await Booking.find(query)
            .populate('eventId')
            .populate('userId', 'name username email');

        const formattedBookings = bookings.map(b => {
            const obj = b.toObject();
            obj.paymentStatus = obj.paymentStatus || obj.paymentstatus || 'non-paid';
            return obj;
        });

        res.json(formattedBookings);
    } catch (error) {
        res.status(500).json({ message: "Error retrieving bookings", error: error.message });
    }
};

// 5. Cancel Booking
exports.cancelBooking = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id).populate('userId', 'email name username');

        if (!booking) {
            return res.status(404).json({
                message: "Booking not found"
            });
        }

        const isOwner = booking.userId && booking.userId._id
            ? booking.userId._id.toString() === req.user._id.toString()
            : booking.userId.toString() === req.user._id.toString();

        if (!isOwner && req.user.role !== 'admin') {
            return res.status(403).json({
                message: "You are not authorized to cancel this booking"
            });
        }

        if (booking.status === 'cancelled') {
            return res.status(400).json({
                message: "Booking is already cancelled"
            });
        }

        // Check original status before changing it
        const wasConfirmed = booking.status === 'confirmed';

        booking.status = 'cancelled';
        await booking.save();

        const event = await Event.findById(booking.eventId);

        // Restore seat only if booking was confirmed
        if (wasConfirmed && event) {
            event.availableSeats += 1;
            await event.save();
        }

        const recipientEmail = booking.userId?.email || req.user?.email;
        const recipientName = booking.userId?.name || booking.userId?.username || req.user?.name || req.user?.username || 'User';

        if (recipientEmail && event) {
            await sendBookingCancelledEmail(recipientEmail, recipientName, event.title);
        }

        res.json({
            message: "Booking cancelled successfully",
            booking
        });
    } catch (error) {
        console.error("CANCEL BOOKING ERROR:", error);
        res.status(500).json({ message: "Failed to cancel booking", error: error.message });
    }
};
