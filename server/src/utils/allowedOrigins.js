// Which websites may call this API (CORS) and open live-update connections.
// CLIENT_URL can list several, separated by commas, e.g.
//   CLIENT_URL=https://hemomatch.vercel.app,http://localhost:5173
const allowedOrigins = () =>
  (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((url) => url.trim()).filter(Boolean);

module.exports = allowedOrigins;
