'use strict';

const { Server } = require('socket.io');

let io;

module.exports = {
    init: (server) => {
        const origins = process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',') : "http://localhost:5173";
        
        io = new Server(server, {
            cors: {
                origin: origins,
                methods: ["GET", "POST"],
                credentials: true
            }
        });

        const BusModel = require('./models/BusModel');

        io.on('connection', (socket) => {
            console.log(`🔌 [SOCKET] --- ✅ Client connecté sur GeoBus Engine (ID: ${socket.id}) ---`);
            
            // 1. Gérer l'entrée dans les "Salles" (Rooms)
            socket.on('join_passenger_room', async () => {
                socket.join('passenger_room');
                console.log(`👥 [SOCKET] Client ${socket.id} a rejoint la salle passagers.`);
                
                // Envoyer les données initiales de la flotte
                try {
                    const buses = await BusModel.findAll();
                    // On formate légèrement pour le mobile (mockant des positions si besoin)
                    const initialBuses = buses.map(b => ({
                        id: b.id_bus.toString(),
                        busNumber: b.immatriculation,
                        line: 'Ligne GeoBus',
                        lat: 36.8188 + (Math.random() - 0.5) * 0.02, // Simulé si pas de data
                        lng: 10.1657 + (Math.random() - 0.5) * 0.02,
                        speed: 0,
                        status: 'onTime',
                        lastUpdate: new Date().toISOString(),
                        driverName: 'Chauffeur Officiel'
                    }));
                    socket.emit('buses:initial', initialBuses);
                } catch (err) {
                    console.error('❌ [SOCKET] Erreur lors de l\'envoi des bus initiaux:', err.message);
                }
            });

            socket.on('disconnect', () => {
                console.log(`📡 [SOCKET] Client disconnected: ${socket.id}`);
            });
        });

        return io;
    },
    getIO: () => {
        if (!io) {
            throw new Error("Socket.io not initialized!");
        }
        return io;
    }
};
