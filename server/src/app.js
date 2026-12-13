// Builds the Express app (kept separate from server.js so it is easy to test).
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const donorRoutes = require('./routes/donorRoutes');
const requestRoutes = require('./routes/requestRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const adminRoutes = require('./routes/adminRoutes');
const communityRoutes = require('./routes/communityRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const allowedOrigins = require('./utils/allowedOrigins');

const app = express();

// On Render the app sits behind one proxy. Trusting it makes req.ip the visitor's real
// address, so rate limits apply per visitor instead of to everyone at once.
app.set('trust proxy', 1);

app.use(cors({ origin: allowedOrigins() }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api', dashboardRoutes); // /api/donor/dashboard, /api/requester/dashboard, /api/admin/dashboard
app.use('/api/donor', donorRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/admin', adminRoutes); // requests, users, reports, settings, announcements
app.use('/api', communityRoutes); // /api/reports, /api/announcements

app.use(notFound);
app.use(errorHandler);

module.exports = app;
