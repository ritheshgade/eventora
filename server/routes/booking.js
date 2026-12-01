const express = require("express");
const router = express.Router();
const { protect, adminProtect } = require("../middleware/auth");
const {
    sendBookingOTP,
    bookEvent,
    getMyBookings,
    confirmBooking,
    cancelBooking
} = require("../controllers/bookingController");
router.post('/send-otp', protect, sendBookingOTP);
router.post('/verify-otp', protect, bookEvent);
router.post('/', protect, bookEvent);
router.get('/my', protect, getMyBookings);
router.put('/:id/confirm', protect, adminProtect, confirmBooking);
router.delete('/:id', protect, cancelBooking);

module.exports = router;
