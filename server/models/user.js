const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    },
    otp: {
        type: String,
        required: false
    },
    role: {
        type: String,
        enum: ['User', 'admin'],
        default: 'User'
    },
    isVerified: {
        type: Boolean,
        default: false
    }
});
module.exports = mongoose.model('User', userSchema);