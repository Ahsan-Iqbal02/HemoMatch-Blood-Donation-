const dns = require('dns');
const mongoose = require('mongoose');

async function connectDB(uri) {
  // Atlas "mongodb+srv://" URIs need an SRV DNS lookup. Some networks/routers refuse it
  // ("querySrv ECONNREFUSED"), so ask Google and Cloudflare DNS directly instead.
  dns.setServers(['8.8.8.8', '1.1.1.1']);

  try {
    await mongoose.connect(uri);
    console.log(`MongoDB connected: ${mongoose.connection.host}`);
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  }
}

module.exports = connectDB;
