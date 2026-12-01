const express = require('express');
const router = express.Router();
const {registerUser, loginUser,verifyotp} = require('../controllers/authcontrollers');
router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/verify-otp', verifyotp);
router.post('/verifyotp', verifyotp);
module.exports = router;

