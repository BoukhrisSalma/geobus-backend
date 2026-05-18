require('dotenv').config();

const app = require('./app');
const { testConnection } = require('./config/db');
const socket = require('./socket');

const PORT = parseInt(process.env.PORT, 10) || 6060;
const HOST = '::'; // Dual-stack: accepts IPv4 (0.0.0.0) + IPv6 (::1) — fixes localhost in modern browsers

async function startServer() {
  try {
    // 1. Verifier la connexion DB avant de lancer le serveur
    await testConnection();

    // 2. Demarrer l'ecoute (UN SEUL APPEL ICI)
    const server = app.listen(PORT, HOST, () => {
      console.log(`\n🚀 [SERVER] GeoBus API is LIVE!`);
      console.log(`📡 [NETWORK] Listening on: http://${HOST}:${PORT}`);
      console.log(`🛠️  [ENV] Mode: ${process.env.NODE_ENV || 'development'}\n`);
    });

    // 2.5 Initialiser Socket.io
    socket.init(server);

    // Gestion des erreurs d'ecoute (ex: port deja pris)
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`\n❌ [ERROR] Port ${PORT} is already in use.`);
        console.error(`💡 [TIP] Kill the previous process or change the PORT in your .env file.\n`);
      } else {
        console.error(`\n❌ [SERVER-ERROR]`, err);
      }
      process.exit(1);
    });

    // 3. Graceful Shutdown
    const shutdown = () => {
      console.log('\n🛑 [SERVER] Shutting down gracefully...');
      server.close(() => {
        console.log('✅ [SERVER] HTTP connections closed. Goodbye!\n');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => { console.log('Received SIGINT'); shutdown(); });
    process.on('SIGTERM', () => { console.log('Received SIGTERM'); shutdown(); });

  } catch (err) {
    console.error(`\n💥 [CRASH] Failed to initialize database:`, err.message);
    process.exit(1);
  }
}

// Lancement de l'application
startServer();

