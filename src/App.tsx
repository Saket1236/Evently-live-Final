import React, { createContext, useContext, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, 
  MapPin, 
  Ticket, 
  User, 
  Plus, 
  Trash2, 
  Edit2, 
  LogOut, 
  LayoutDashboard, 
  Search,
  ChevronRight,
  Clock,
  Shield,
  ArrowRight
} from 'lucide-react';

// --- Types ---
interface User {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
}

interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  imageUrl: string;
  totalTickets: number;
  availableTickets: number;
}

interface Booking extends Event {
  bookingId: string;
  bookingDate: string;
}

// --- Auth Context ---
interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser && token) {
      setUser(JSON.parse(savedUser));
    }
    setIsLoading(false);
  }, [token]);

  const login = (newToken: string, newUser: User) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

// --- API Helpers ---
const API_URL = '/api';

const apiFetch = async (endpoint: string, options: RequestInit = {}, token?: string | null) => {
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };
  const response = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
  
  const contentType = response.headers.get('content-type');
  if (!contentType || !contentType.includes('application/json')) {
    const text = await response.text();
    console.error('Non-JSON response received:', text);
    throw new Error(`Server returned non-JSON response (${response.status}). This usually means the backend is not running or the database connection failed.`);
  }

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong');
  }
  return data;
};

// --- Components ---

const Navbar = ({ onNavigate }: { onNavigate: (page: string) => void }) => {
  const { user, logout } = useAuth();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100 px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div 
          className="flex items-center gap-2 cursor-pointer" 
          onClick={() => onNavigate('home')}
        >
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-xl">E</div>
          <span className="text-2xl font-bold tracking-tight text-gray-900">Evently</span>
        </div>

        <div className="flex items-center gap-8">
          <button onClick={() => onNavigate('home')} className="text-sm font-medium text-gray-600 hover:text-indigo-600 transition-colors">Events</button>
          {user ? (
            <div className="flex items-center gap-6">
              {user.role === 'admin' && (
                <button onClick={() => onNavigate('admin')} className="flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-indigo-600 transition-colors">
                  <Shield size={16} /> Admin
                </button>
              )}
              <button onClick={() => onNavigate('profile')} className="flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-indigo-600 transition-colors">
                <User size={16} /> Profile
              </button>
              <button onClick={logout} className="p-2 text-gray-400 hover:text-red-500 transition-colors">
                <LogOut size={20} />
              </button>
            </div>
          ) : (
            <button 
              onClick={() => onNavigate('login')}
              className="bg-indigo-600 text-white px-6 py-2 rounded-full text-sm font-semibold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
            >
              Log In
            </button>
          )}
        </div>
      </div>
    </nav>
  );
};

interface EventCardProps {
  event: Event;
  onBook?: (id: string) => void;
  onEdit?: (event: Event) => void;
  onDelete?: (id: string) => void;
  isAdmin?: boolean;
}

const EventCard: React.FC<EventCardProps> = ({ event, onBook, onEdit, onDelete, isAdmin }) => {
  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5 }}
      className="bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 group"
    >
      <div className="relative h-56 overflow-hidden">
        <img src={event.imageUrl} alt={event.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
        <div className="absolute top-4 right-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-bold text-indigo-600 shadow-sm">
          {event.availableTickets} tickets left
        </div>
      </div>
      <div className="p-6">
        <div className="flex items-center gap-4 text-xs font-medium text-gray-400 mb-3 uppercase tracking-wider">
          <span className="flex items-center gap-1"><Calendar size={14} /> {event.date}</span>
          <span className="flex items-center gap-1"><Clock size={14} /> {event.time}</span>
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-indigo-600 transition-colors">{event.title}</h3>
        <p className="text-gray-500 text-sm line-clamp-2 mb-6 leading-relaxed">{event.description}</p>
        <div className="flex items-center gap-2 text-sm text-gray-600 mb-6 italic">
          <MapPin size={14} className="text-indigo-500" /> {event.location}
        </div>
        
        <div className="flex items-center justify-between">
          {isAdmin ? (
            <div className="flex gap-2 w-full">
              <button 
                onClick={() => onEdit?.(event)}
                className="flex-1 flex items-center justify-center gap-2 bg-gray-50 text-gray-600 py-2 rounded-xl text-sm font-bold hover:bg-gray-100 transition-colors"
              >
                <Edit2 size={16} /> Edit
              </button>
              <button 
                onClick={() => onDelete?.(event.id)}
                className="flex-1 flex items-center justify-center gap-2 bg-red-50 text-red-500 py-2 rounded-xl text-sm font-bold hover:bg-red-100 transition-colors"
              >
                <Trash2 size={16} /> Delete
              </button>
            </div>
          ) : (
            <button 
              onClick={() => onBook?.(event.id)}
              disabled={event.availableTickets === 0}
              className={`w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-bold transition-all ${
                event.availableTickets === 0 
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-100 active:scale-95'
              }`}
            >
              <Ticket size={18} /> {event.availableTickets === 0 ? 'Sold Out' : 'Book Free Ticket'}
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
};

interface BookingCardProps {
  booking: any;
}

const BookingCard: React.FC<BookingCardProps> = ({ booking }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-6"
    >
      <img src={booking.imageUrl} alt={booking.title} className="w-24 h-24 rounded-2xl object-cover" />
      <div className="flex-1">
        <h4 className="text-lg font-bold text-gray-900 mb-1">{booking.title}</h4>
        <div className="flex flex-wrap gap-4 text-sm text-gray-500">
          <span className="flex items-center gap-1"><Calendar size={14} /> {booking.date}</span>
          <span className="flex items-center gap-1"><Clock size={14} /> {booking.time}</span>
          <span className="flex items-center gap-1 text-gray-900 font-medium">Ticket ID: {booking.id.split('-')[0].toUpperCase()}</span>
        </div>
      </div>
      <div className="text-right">
        <div className="text-xs text-gray-400 mb-1">Booked on</div>
        <div className="text-sm font-bold text-gray-600">{new Date(booking.bookingDate).toLocaleDateString()}</div>
      </div>
    </motion.div>
  );
};

// --- Pages ---

const HomePage = ({ onBook }: { onBook: (id: string) => void }) => {
  const [events, setEvents] = useState<Event[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch('/events')
      .then(setEvents)
      .catch(err => {
        console.error(err);
        setError(err.message);
      });
  }, []);

  const filteredEvents = events.filter(e => 
    e.title.toLowerCase().includes(search.toLowerCase()) ||
    e.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="pt-32 pb-20 px-6 max-w-7xl mx-auto">
      <header className="mb-16 text-center max-w-3xl mx-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="inline-block bg-indigo-50 text-indigo-600 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-6"
        >
          Tech Hub Nashik
        </motion.div>
        <h1 className="text-6xl font-black text-gray-900 mb-6 leading-tight">
          Discover. Connect. <span className="text-indigo-600">Upgrade.</span>
        </h1>
        <p className="text-xl text-gray-500 mb-10 leading-relaxed">
          The ultimate platform for developers and students in Nashik. 
          Book free tickets to the hottest technical events, workshops, and meetups.
        </p>
        
        <div className="relative max-w-xl mx-auto group">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
          <input 
            type="text"
            placeholder="Search events, topics, or organizers..."
            className="w-full bg-white border-2 border-gray-100 rounded-full py-5 pl-16 pr-8 text-lg focus:outline-none focus:border-indigo-500 shadow-xl shadow-gray-100 transition-all"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-8 bg-red-50 border border-red-100 text-red-600 p-6 rounded-3xl text-sm font-medium"
          >
            <p className="mb-2 font-bold">⚠️ Connection Issue</p>
            <p>{error}</p>
            <p className="mt-2 text-xs opacity-70">Make sure you have added the <code className="bg-red-100 px-1 rounded">MONGODB_URI</code> to your Secrets.</p>
          </motion.div>
        )}
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <AnimatePresence mode="popLayout">
          {filteredEvents.map(event => (
            <EventCard key={event.id} event={event} onBook={onBook} />
          ))}
        </AnimatePresence>
      </div>

      {!error && filteredEvents.length === 0 && (
        <div className="text-center py-20 bg-gray-50 rounded-3xl mt-12 border-2 border-dashed border-gray-200">
          <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
            <Search size={32} />
          </div>
          <p className="text-gray-500 font-medium">No events found matching your search.</p>
        </div>
      )}
    </div>
  );
};

const LoginPage = ({ onPageChange }: { onPageChange: (p: string) => void }) => {
  const { login } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [formData, setFormData] = useState({ email: '', password: '', name: '' });
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const endpoint = isRegister ? '/auth/register' : '/auth/login';
    try {
      const data = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(formData),
      });
      login(data.token, data.user);
      onPageChange('home');
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 pt-20">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white p-10 rounded-[2.5rem] shadow-2xl shadow-indigo-100 border border-gray-100 w-full max-w-md"
      >
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center text-white font-bold text-3xl mx-auto mb-6 shadow-lg shadow-indigo-200">E</div>
          <h2 className="text-3xl font-black text-gray-900">{isRegister ? 'Join Evently' : 'Welcome Back'}</h2>
          <p className="text-gray-500 mt-2">{isRegister ? 'Start your tech journey in Nashik' : 'Log in to manage your tickets'}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {isRegister && (
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 invisible h-0">Name</label>
              <input 
                type="text" 
                placeholder="Full Name"
                className="w-full bg-gray-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white rounded-2xl p-4 transition-all outline-none"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
          )}
          <div>
            <input 
              type="email" 
              placeholder="Email Address"
              className="w-full bg-gray-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white rounded-2xl p-4 transition-all outline-none"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>
          <div>
            <input 
              type="password" 
              placeholder="Password"
              className="w-full bg-gray-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white rounded-2xl p-4 transition-all outline-none"
              required
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            />
          </div>

          {error && <p className="text-red-500 text-sm font-medium bg-red-50 p-4 rounded-xl">{error}</p>}

          <button 
            type="submit" 
            className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95"
          >
            {isRegister ? 'Create Account' : 'Log In'}
          </button>
        </form>

        <div className="mt-8 text-center">
          <button 
            onClick={() => setIsRegister(!isRegister)}
            className="text-indigo-600 font-bold hover:underline"
          >
            {isRegister ? 'Already have an account? Log in' : 'New to Evently? Sign up now'}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const ProfilePage = () => {
  const { user, token } = useAuth();
  const [bookings, setBookings] = useState<any[]>([]);

  useEffect(() => {
    if (token) {
      apiFetch('/user/bookings', {}, token).then(setBookings);
    }
  }, [token]);

  return (
    <div className="pt-32 pb-20 px-6 max-w-5xl mx-auto">
      <div className="flex items-end justify-between mb-12">
        <div>
          <div className="flex items-center gap-4 mb-4">
            <div className="w-20 h-20 bg-indigo-100 rounded-3xl flex items-center justify-center text-indigo-600">
              <User size={40} />
            </div>
            <div>
              <h1 className="text-4xl font-black text-gray-900">{user?.name}</h1>
              <p className="text-indigo-600 font-medium">{user?.email}</p>
            </div>
          </div>
        </div>
        <div className="text-right pb-2">
          <div className="text-4xl font-black text-gray-900">{bookings.length}</div>
          <div className="text-sm font-bold text-gray-400 uppercase tracking-widest">Tickets Booked</div>
        </div>
      </div>

      <div className="space-y-12">
        <section>
          <h2 className="text-2xl font-black text-gray-900 mb-8 flex items-center gap-3">
            <Ticket className="text-indigo-600" /> My Booked Events
          </h2>
          {bookings.length > 0 ? (
            <div className="grid grid-cols-1 gap-4">
              {bookings.map(booking => (
                <BookingCard key={booking.id} booking={booking} />
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-gray-50 rounded-[2.5rem] border-2 border-dashed border-gray-200">
              <p className="text-gray-400 font-medium">You haven't booked any events yet.</p>
              <button className="text-indigo-600 font-bold mt-4 hover:underline flex items-center gap-2 mx-auto">
                Explore Events <ArrowRight size={16} />
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

const AdminPage = () => {
  const { token } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [isEditing, setIsEditing] = useState<Event | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    location: '',
    imageUrl: '',
    totalTickets: 0
  });

  const loadEvents = () => apiFetch('/events').then(setEvents);

  useEffect(() => {
    loadEvents();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const endpoint = isEditing ? `/events/${isEditing.id}` : '/events';
    const method = isEditing ? 'PUT' : 'POST';
    await apiFetch(endpoint, {
      method,
      body: JSON.stringify(formData),
    }, token);
    setIsEditing(null);
    setIsAdding(false);
    setFormData({ title: '', description: '', date: '', time: '', location: '', imageUrl: '', totalTickets: 0 });
    loadEvents();
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this event?')) {
      await apiFetch(`/events/${id}`, { method: 'DELETE' }, token);
      loadEvents();
    }
  };

  const openEdit = (event: Event) => {
    setIsEditing(event);
    setFormData({ ...event });
    setIsAdding(true);
  };

  return (
    <div className="pt-32 pb-20 px-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-12">
        <div>
          <h1 className="text-4xl font-black text-gray-900 border-l-8 border-indigo-600 pl-6">Admin Control Panel</h1>
          <p className="text-gray-500 mt-2 pl-6">Manage Nashik's technical events ecosystem</p>
        </div>
        <button 
          onClick={() => { setIsAdding(true); setIsEditing(null); setFormData({ title: '', description: '', date: '', time: '', location: '', imageUrl: '', totalTickets: 0 }); }}
          className="flex items-center gap-2 bg-indigo-600 text-white px-8 py-4 rounded-2xl font-bold shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95"
        >
          <Plus size={20} /> New Event
        </button>
      </div>

      {isAdding && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white border-2 border-indigo-600 p-10 rounded-[2.5rem] mb-12 shadow-2xl shadow-indigo-50"
        >
          <h2 className="text-2xl font-black text-gray-900 mb-8">{isEditing ? 'Edit Event' : 'Create New Technical Event'}</h2>
          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Event Title</label>
              <input 
                type="text" 
                placeholder="e.g., Nashik React Bootcamp"
                className="w-full bg-gray-50 rounded-2xl p-4 outline-none focus:bg-white border-2 border-transparent focus:border-indigo-600 transition-all"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Description</label>
              <textarea 
                placeholder="Full event details..."
                className="w-full bg-gray-50 rounded-2xl p-4 outline-none focus:bg-white border-2 border-transparent focus:border-indigo-600 transition-all min-h-32"
                required
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Date</label>
              <input 
                type="date" 
                className="w-full bg-gray-50 rounded-2xl p-4 outline-none focus:bg-white border-2 border-transparent focus:border-indigo-600 transition-all"
                required
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Time</label>
              <input 
                type="time" 
                className="w-full bg-gray-50 rounded-2xl p-4 outline-none focus:bg-white border-2 border-transparent focus:border-indigo-600 transition-all"
                required
                value={formData.time}
                onChange={(e) => setFormData({ ...formData, time: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Location</label>
              <input 
                type="text" 
                placeholder="College/Hub Name"
                className="w-full bg-gray-50 rounded-2xl p-4 outline-none focus:bg-white border-2 border-transparent focus:border-indigo-600 transition-all"
                required
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Total Tickets</label>
              <input 
                type="number" 
                className="w-full bg-gray-50 rounded-2xl p-4 outline-none focus:bg-white border-2 border-transparent focus:border-indigo-600 transition-all"
                required
                value={formData.totalTickets}
                onChange={(e) => setFormData({ ...formData, totalTickets: parseInt(e.target.value) })}
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Hero Image URL</label>
              <input 
                type="url" 
                placeholder="https://images.unsplash.com/..."
                className="w-full bg-gray-50 rounded-2xl p-4 outline-none focus:bg-white border-2 border-transparent focus:border-indigo-600 transition-all"
                required
                value={formData.imageUrl}
                onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
              />
            </div>
            <div className="md:col-span-2 flex gap-4 pt-4">
              <button 
                type="submit" 
                className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all"
              >
                {isEditing ? 'Update Event' : 'Launch Event'}
              </button>
              <button 
                type="button" 
                onClick={() => setIsAdding(false)}
                className="bg-gray-100 text-gray-600 px-8 py-4 rounded-2xl font-bold hover:bg-gray-200 transition-all"
              >
                Cancel
              </button>
            </div>
          </form>
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {events.map(event => (
          <EventCard 
            key={event.id} 
            event={event} 
            isAdmin 
            onEdit={openEdit}
            onDelete={handleDelete}
          />
        ))}
      </div>
    </div>
  );
};

// --- App Root ---

const AppContent = () => {
  const [page, setPage] = useState('home');
  const { user, token } = useAuth();

  const handleBook = async (eventId: string) => {
    if (!token) {
      setPage('login');
      return;
    }
    try {
      await apiFetch('/bookings', {
        method: 'POST',
        body: JSON.stringify({ eventId }),
      }, token);
      alert('Ticket booked successfully! Check your profile.');
      setPage('profile');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const renderPage = () => {
    switch (page) {
      case 'home': return <HomePage onBook={handleBook} />;
      case 'login': return <LoginPage onPageChange={setPage} />;
      case 'profile': return <ProfilePage />;
      case 'admin': return (user?.role === 'admin' ? <AdminPage /> : <HomePage onBook={handleBook} />);
      default: return <HomePage onBook={handleBook} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFDFD] font-sans antialiased text-gray-900">
      <Navbar onNavigate={setPage} />
      <AnimatePresence mode="wait">
        <motion.div
          key={page}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {renderPage()}
        </motion.div>
      </AnimatePresence>
      <footer className="py-12 border-t border-gray-100 mt-20">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <div className="text-gray-400 text-sm font-medium">© 2026 Evently Nashik. Built for future developers.</div>
          <div className="flex gap-8 text-sm font-bold text-gray-400 uppercase tracking-widest">
            <a href="#" className="hover:text-indigo-600 transition-colors">Twitter</a>
            <a href="#" className="hover:text-indigo-600 transition-colors">LinkedIn</a>
            <a href="#" className="hover:text-indigo-600 transition-colors">GitHub</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
