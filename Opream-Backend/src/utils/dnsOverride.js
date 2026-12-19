'use strict';
// Optional: force specific DNS servers (e.g. when your network blocks MongoDB Atlas SRV lookups).
// Off by default. Enable with:  DNS_SERVERS=8.8.8.8,8.8.4.4   in .env
require('dotenv').config();
if (process.env.DNS_SERVERS) {
  require('dns').setServers(process.env.DNS_SERVERS.split(',').map((s) => s.trim()).filter(Boolean));
}
