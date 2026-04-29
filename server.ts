import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JWT_SECRET = process.env.JWT_SECRET || 'evently-secret-key-123';
const MONGODB_URI = process.env.MONGODB_URI;

// --- MongoDB Schemas ---

const userSchema = new mongoose.Schema({
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  name: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' }
});

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  date: { type: String, required: true },
  time: { type: String, required: true },
  location: { type: String, required: true },
  imageUrl: { type: String },
  totalTickets: { type: Number, required: true },
  availableTickets: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now }
});

const bookingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  bookingDate: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Event = mongoose.model('Event', eventSchema);
const Booking = mongoose.model('Booking', bookingSchema);

// --- Database Logic ---

let isDbConnected = false;

async function connectDB() {
  if (!MONGODB_URI) {
    console.error('CRITICAL: MONGODB_URI is not set in Secrets. API will stay in maintenance mode.');
    return;
  }
  
  console.log('Attempting to connect to MongoDB Atlas...');
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 10000,
    });
    console.log('✅ Successfully connected to MongoDB Atlas');
    isDbConnected = true;
    await seedAdmin();
    await seedEvents();
  } catch (error) {
    console.error('❌ FAILED TO CONNECT TO MONGODB:');
    console.error(error);
    // Keep isDbConnected false so middleware returns 503 instead of hanging
  }
}

async function seedAdmin() {
  const adminEmail = 'admin@evently.com';
  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    const hashedPassword = bcrypt.hashSync('admin123', 10);
    await User.create({
      email: adminEmail,
      password: hashedPassword,
      name: 'Admin User',
      role: 'admin'
    });
    console.log('Admin user seeded');
  }
}

async function seedEvents() {
  const count = await Event.countDocuments();
  if (count === 0) {
    const seedEvents = [
      {
        title: 'Nashik AI & Data Science Meetup',
        description: 'Join us for an evening of deep learning, neural networks, and Nashik tech networking. We will explore the latest trends in Generative AI and how local startups are leveraging them.',
        date: '2026-05-15',
        time: '18:00',
        location: 'Nashik Engineering College, Gangapur Road',
        imageUrl: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&q=80&w=1000',
        totalTickets: 100,
        availableTickets: 100
      },
      {
        title: 'Full Stack React Workshop',
        description: 'Hands-on workshop on building production-grade React apps with Vite, Tailwind, and Node.js. Perfect for students wanting to build their first portfolio projects.',
        date: '2026-05-22',
        time: '10:00',
        location: 'DevHub Nashik, College Road',
        imageUrl: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&q=80&w=1000',
        totalTickets: 50,
        availableTickets: 50
      },
      {
        title: 'Web3 & Blockchain Nashik Summit',
        description: 'Exploring the future of decentralized applications. Network with blockchain experts and learn about Smart Contracts and Ethereum development.',
        date: '2026-06-05',
        time: '14:00',
        location: 'MET Bhujbal Knowledge City, Adgaon',
        imageUrl: 'https://images.unsplash.com/photo-1639762681485-074b7f938ba0?auto=format&fit=crop&q=80&w=1000',
        totalTickets: 120,
        availableTickets: 120
      }
    ];
    await Event.insertMany(seedEvents);
    console.log('Initial events seeded');
  }
}

// --- Server Setup ---

async function startServer() {
  // Connect to DB in background so server starts listening immediately
  connectDB();

  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // Database Readiness Middleware for API routes
  app.use('/api', (req, res, next) => {
    if (!isDbConnected) {
      return res.status(503).json({ 
        error: 'Database is still connecting or failed to connect. Please check your MONGODB_URI secret.' 
      });
    }
    next();
  });

  // Auth Middleware
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.sendStatus(403);
      req.user = user;
      next();
    });
  };

  const isAdminMiddleware = (req: any, res: any, next: any) => {
    if (req.user?.role !== 'admin') return res.sendStatus(403);
    next();
  };

  // Auth Routes
  app.post('/api/auth/register', async (req, res) => {
    const { email, password, name } = req.body;
    try {
      const hashedPassword = bcrypt.hashSync(password, 10);
      const user = await User.create({ email, password: hashedPassword, name });
      const token = jwt.sign({ id: user._id, email, role: 'user' }, JWT_SECRET);
      res.json({ token, user: { id: user._id, email, name, role: 'user' } });
    } catch (error) {
      res.status(400).json({ error: 'Email already exists' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    try {
      const user = await User.findOne({ email });
      if (user && bcrypt.compareSync(password, user.password)) {
        const token = jwt.sign({ id: user._id, email: user.email, role: user.role }, JWT_SECRET);
        res.json({ token, user: { id: user._id, email: user.email, name: user.name, role: user.role } });
      } else {
        res.status(401).json({ error: 'Invalid credentials' });
      }
    } catch (err) {
      res.status(500).json({ error: 'Authentication failed' });
    }
  });

  // Events Routes
  app.get('/api/events', async (req, res) => {
    try {
      const events = await Event.find().sort({ date: 1 });
      res.json(events.map(e => ({ ...e.toObject(), id: e._id })));
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch events' });
    }
  });

  app.get('/api/events/:id', async (req, res) => {
    try {
      const event = await Event.findById(req.params.id);
      if (!event) return res.status(404).json({ error: 'Event not found' });
      res.json({ ...event.toObject(), id: event._id });
    } catch (err) {
      res.status(400).json({ error: 'Invalid ID' });
    }
  });

  app.post('/api/events', authenticateToken, isAdminMiddleware, async (req, res) => {
    const { title, description, date, time, location, imageUrl, totalTickets } = req.body;
    const event = await Event.create({
      title, description, date, time, location, imageUrl, totalTickets,
      availableTickets: totalTickets
    });
    res.json({ ...event.toObject(), id: event._id });
  });

  app.put('/api/events/:id', authenticateToken, isAdminMiddleware, async (req, res) => {
    const { title, description, date, time, location, imageUrl, totalTickets } = req.body;
    await Event.findByIdAndUpdate(req.params.id, {
      title, description, date, time, location, imageUrl, totalTickets
    });
    res.json({ success: true });
  });

  app.delete('/api/events/:id', authenticateToken, isAdminMiddleware, async (req, res) => {
    await Event.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  });

  // Booking Routes
  app.post('/api/bookings', authenticateToken, async (req: any, res) => {
    const { eventId } = req.body;
    const userId = req.user.id;

    try {
      const event = await Event.findById(eventId);
      if (!event || event.availableTickets <= 0) {
        return res.status(400).json({ error: 'No tickets available' });
      }

      const alreadyBooked = await Booking.findOne({ userId, eventId });
      if (alreadyBooked) {
        return res.status(400).json({ error: 'You have already booked this event' });
      }

      // Use a session for atomicity if your MongoDB supports it (Atlas does)
      const session = await mongoose.startSession();
      try {
        session.startTransaction();
        await Booking.create([{ userId, eventId }], { session });
        await Event.findByIdAndUpdate(eventId, { $inc: { availableTickets: -1 } }, { session });
        await session.commitTransaction();
        session.endSession();
        res.json({ success: true });
      } catch (err) {
        await session.abortTransaction();
        session.endSession();
        throw err;
      }
    } catch (error) {
      res.status(500).json({ error: 'Booking failed' });
    }
  });

  app.get('/api/user/bookings', authenticateToken, async (req: any, res) => {
    const bookings = await Booking.find({ userId: req.user.id })
      .populate('eventId')
      .sort({ bookingDate: -1 });
    
    const result = bookings.map((b: any) => {
      const event = b.eventId;
      return {
        id: b._id,
        bookingDate: b.bookingDate,
        title: event.title,
        date: event.date,
        time: event.time,
        location: event.location,
        imageUrl: event.imageUrl
      };
    });
    res.json(result);
  });

  // Explicitly handle unmatched API routes with JSON 404
  app.all('/api/*', (req, res) => {
    res.status(404).json({ error: `Path ${req.originalUrl} not found on this server.` });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
