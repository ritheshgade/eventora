const mongoose = require('mongoose');
const eventSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    date: {
        type: Date,
        required: true
    },
    location: {
        type: String,
        required: true
    },
    category: {
        type: String,
        required: true
    },
    totalSeats: {
        type: Number,
        required: true
    },
    availableSeats: {
        type: Number,
        required: true
    },
    price: {
        type: Number,
        required: true
    },
    image: {
        type: String,
        required: true
    },
    createdby: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: function () {
            return this.source !== 'serpapi';
        }
    },
    source: {
        type: String,
        enum: ['local', 'serpapi'],
        default: 'local'
    },
    externalId: {
        type: String,
        unique: true,
        sparse: true
    },
    externalUrl: {
        type: String
    },
    whenText: {
        type: String
    },
    venueName: {
        type: String
    },
    ticketInfo: [
        {
            source: String,
            link: String
        }
    ]
   },   {timestamps: true});
module.exports = mongoose.model('Event', eventSchema);