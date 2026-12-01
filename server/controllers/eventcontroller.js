const Event = require('../models/Event');
const { fetchSerpApiEvents } = require('../utils/serpapi');
const { sendEventNotificationEmail } = require('../utils/email');

const formatEvent = (event) => {
    const obj = event.toObject ? event.toObject() : event;
    const finalPrice = obj.price !== undefined ? obj.price : obj.ticketPrice;
    return {
        ...obj,
        source: obj.source || 'local',
        price: finalPrice,
        ticketPrice: finalPrice
    };
};

const syncSerpApiEvents = async ({ search, location, gl, hl } = {}) => {
    const { events, cached, query } = await fetchSerpApiEvents({ search, location, gl, hl });
    const syncedEvents = await Promise.all(
        events.map((item) =>
            Event.findOneAndUpdate(
                { externalId: item.externalId },
                {
                    $set: {
                        source: 'serpapi',
                        title: item.title,
                        description: item.description,
                        date: item.date,
                        whenText: item.whenText,
                        location: item.location,
                        venueName: item.venueName,
                        category: item.category,
                        image: item.image,
                        externalUrl: item.externalUrl,
                        ticketInfo: item.ticketInfo
                    },
                    $setOnInsert: {
                        externalId: item.externalId,
                        totalSeats: 100,
                        availableSeats: 100,
                        price: 0
                    }
                },
                { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
            )
        )
    );
    return { syncedEvents, cached, query };
};

exports.getIrlEvents = async (req, res) => {
    try {
        const search = req.query.search || req.query.q || '';
        const location = req.query.location || '';
        const { syncedEvents, cached, query } = await syncSerpApiEvents({
            search,
            location,
            gl: req.query.gl,
            hl: req.query.hl
        });

        res.json({
            events: syncedEvents.map(formatEvent),
            cached,
            query
        });
    } catch (error) {
        const statusCode = error.code === 'SERPAPI_NOT_CONFIGURED' ? 400 : 502;
        res.status(statusCode).json({
            message: error.message || 'Failed to fetch IRL events',
            configured: error.code !== 'SERPAPI_NOT_CONFIGURED'
        });
    }
};

exports.getAllEvents = async (req, res) => {
    try {
        if (req.query.includeIrl === 'true' || req.query.source === 'serpapi') {
            try {
                await syncSerpApiEvents({
                    search: req.query.search,
                    location: req.query.location,
                    gl: req.query.gl,
                    hl: req.query.hl
                });
            } catch (irlError) {
                console.warn('SerpApi IRL sync skipped:', irlError.message);
            }
        }

        const andConditions = [];
        if (req.query.search) {
            andConditions.push({
                $or: [
                    { title: { $regex: req.query.search, $options: 'i' } },
                    { description: { $regex: req.query.search, $options: 'i' } },
                    { location: { $regex: req.query.search, $options: 'i' } }
                ]
            });
        }
        if (req.query.source === 'local') {
            andConditions.push({
                $or: [{ source: 'local' }, { source: { $exists: false } }]
            });
        } else if (req.query.source === 'serpapi') {
            andConditions.push({ source: 'serpapi' });
        }

        const filter = andConditions.length > 0 ? { $and: andConditions } : {};

        if (req.query.category) {
            filter.category = req.query.category;
        }
        if (req.query.date) {
            filter.date = { $gte: new Date(req.query.date) };
        }
        if (req.query.location) {
            filter.location = { $regex: req.query.location, $options: 'i' };
        }
        if (req.query.price) {
            filter.price = { $lte: parseFloat(req.query.price) };
        }
        const events = await Event.find(filter).sort({ date: 1 });
        res.json(events.map(formatEvent));
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getEventById = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }
        res.json(formatEvent(event));
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.createEvent = async (req, res) => {
    try {
        const { title, description, date, location, category, totalSeats, availableSeats, price, ticketPrice, image } = req.body;
        const eventPrice = price !== undefined && price !== '' ? Number(price) : Number(ticketPrice || 0);
        const seats = Number(totalSeats || 0);
        const avSeats = availableSeats !== undefined && availableSeats !== '' ? Number(availableSeats) : seats;

        const newEvent = new Event({
            title,
            description,
            date: date || new Date(),
            location,
            category: category || 'General',
            totalSeats: seats,
            availableSeats: avSeats,
            price: eventPrice,
            image: image || 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?q=80&w=3000&auto=format&fit=crop',
            createdby: req.user?._id
        });

        const savedEvent = await newEvent.save();
        res.status(201).json(formatEvent(savedEvent));
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};
exports.updateEvent = async (req, res) => {
    const { title, description, date, location, category, totalSeats, availableSeats, price, image } = req.body;
    try {
        const event = await Event.findByIdAndUpdate(req.params.id, {
        title,
        description,
        date,
        location,
        category,
        totalSeats,
        availableSeats,
        price,
        image
    },{ new: true });
    if (!event) {
        return res.status(404).json({ message: 'Event not found' });
    }
    Object.assign(event, req.body);
    const updatedEvent = await event.save();
        res.json(updatedEvent);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
exports.deleteEvent = async (req, res) => {
    try {
        const event = await Event.findByIdAndDelete(req.params.id);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }
        res.json({ message: 'Event deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.notifyEvent = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }

        const clientOrigin = process.env.CLIENT_URL || req.headers.origin || 'http://localhost:5173';
        const bookUrl = `${clientOrigin.replace(/\/$/, '')}/events/${event._id}`;
        const result = await sendEventNotificationEmail(
            req.user.email,
            req.user.name || req.user.username || 'User',
            formatEvent(event),
            bookUrl
        );

        if (!result.sent) {
            return res.status(400).json({
                message: result.error || 'Email service is not configured in server/.env'
            });
        }

        res.json({
            message: `Event details sent to ${req.user.email}`,
            provider: result.provider
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

