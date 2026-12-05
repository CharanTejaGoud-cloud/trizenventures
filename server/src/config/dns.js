import dns from "node:dns";

// Optional local development workaround.
// Some Windows/Node setups report 127.0.0.1 as the DNS server, which breaks
// MongoDB Atlas SRV lookups. Set DNS_SERVERS=8.8.8.8,1.1.1.1 in server/.env.
// Leave it empty in production unless your host requires it.
export const configureDns = () => {
  const servers = (process.env.DNS_SERVERS || "")
    .split(",")
    .map((server) => server.trim())
    .filter(Boolean);

  if (servers.length > 0) {
    dns.setServers(servers);
    console.log(`Using custom DNS servers: ${servers.join(", ")}`);
  }
};
