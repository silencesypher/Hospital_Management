import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import usersRoutes from './routes/users.routes.js';
import patientsRoutes from './routes/patients.routes.js';
import doctorsRoutes from './routes/doctors.routes.js';
import appointmentsRoutes from './routes/appointments.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();
const PORT = process.env.PORT || 5000;

// On Render (and most hosts) requests reach us through a proxy, so every request seems to come
// from the proxy's address. TRUST_PROXY=1 tells Express to read the real visitor's address
// from the proxy's X-Forwarded-For header; the login limiter counts attempts per real address.
// Leave it unset locally: without a proxy, anyone could fake that header.
if (process.env.TRUST_PROXY) {
  app.set('trust proxy', Number(process.env.TRUST_PROXY));
}

// "http://a.com, http://b.com" -> ['http://a.com', 'http://b.com']
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim());

// helmet adds security headers to every response, e.g. "don't let other sites put this in a frame"
// and "only talk to me over HTTPS". It also removes "X-Powered-By: Express", which tells
// attackers what software we run.
app.use(helmet());

// CORS: tells browsers which websites may call this API.
// Must come before the routes so every response gets the CORS headers.
app.use(cors({ origin: allowedOrigins }));

// Lets the server read JSON sent in request bodies
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Hospital Management API is running');
});

// Every route inside healthRoutes starts with /api/health
// TEMPORARY (Step 52): shows how the caller's address arrives through Render's proxies.
// Only echoes the caller's own request; removed again once TRUST_PROXY is settled.
app.get('/api/debug/ip', (req, res) => {
  const h = req.headers;
  res.json({
    ip: req.ip, // what the login limiter uses
    ips: req.ips,
    socket: req.socket.remoteAddress,
    trustProxy: app.get('trust proxy'),
    xForwardedFor: h['x-forwarded-for'] ?? null,
    cfConnectingIp: h['cf-connecting-ip'] ?? null,
    trueClientIp: h['true-client-ip'] ?? null,
    xRealIp: h['x-real-ip'] ?? null,
  });
});

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/patients', patientsRoutes);
app.use('/api/doctors', doctorsRoutes);
app.use('/api/appointments', appointmentsRoutes);
app.use('/api/dashboard', dashboardRoutes);

// These two must come AFTER all routes
app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  // Not "localhost": on Render the server is reached through its public address
  console.log(`Server listening on port ${PORT}`);
});
