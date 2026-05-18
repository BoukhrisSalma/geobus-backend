'use strict';

/**
 * simulate_gps.js
 * Optimized GPS Simulator for GeoBus.
 * Fetches real bus IDs from DB, handles dynamic updates, and FK constraints.
 */

require('dotenv').config();
const http = require('http');
const mysql = require('mysql2/promise');

const API_URL = 'http://localhost:6062/api/v1/gps/track';
const INTERVAL = 3000; // 3 seconds

// DB Connection Configuration
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'salma',
    database: process.env.DB_NAME || 'GeoBus_DB',
    port: parseInt(process.env.DB_PORT, 10) || 3306
};

let db;
let busIds = [];
const busData = new Map(); // Local cache for bus positions and state

// ━━━ 1. Dynamic DB fetch for bus IDs ━━━
async function getActiveBusIds() {
    try {
        const [buses] = await db.query('SELECT id_bus, immatriculation FROM bus');
        buses.forEach(b => {
            if (!busData.has(b.id_bus)) {
                // Initialize with Tunis coordinates if new bus detected
                busData.set(b.id_bus, {
                    id: b.id_bus,
                    immatriculation: b.immatriculation,
                    lat: 36.8065 + (Math.random() - 0.5) * 0.05,
                    lng: 10.1815 + (Math.random() - 0.5) * 0.05,
                    speed: Math.floor(Math.random() * 40) + 30,
                    heading: Math.random() * 2 * Math.PI // Direction in radians
                });
            } else {
                // Update immatriculation in case it changed
                const current = busData.get(b.id_bus);
                current.immatriculation = b.immatriculation;
                if (current.heading === undefined) current.heading = Math.random() * 2 * Math.PI;
            }
        });
        return buses.map(b => b.id_bus);
    } catch (err) {
        console.error(`❌ [GPS-DB] Failed to fetch buses: ${err.message}`);
        return busIds; // Fallback to current list
    }
}

function sendUpdate(bus) {
    const payload = JSON.stringify({
        bus_id: bus.id,
        lat: bus.lat,
        lng: bus.lng,
        speed: bus.speed,
        status: bus.speed > 0 ? 'En service' : 'Maintenance'
    });

    const options = {
        hostname: 'localhost',
        port: 6062,
        path: '/api/v1/gps/track',
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Content-Length': payload.length
        }
    };

    const req = http.request(options, (res) => {
        if (res.statusCode === 200) {
            process.stdout.write(`\r✅ [SIM] ${bus.immatriculation.padEnd(15)} | Pos: ${bus.lat.toFixed(5)}, ${bus.lng.toFixed(5)} | Speed: ${Math.round(bus.speed)} km/h   `);
        }
    });

    req.on('error', () => { /* Silent network errors to keep log clean */ });
    req.write(payload);
    req.end();
}

async function moveBuses() {
    for (const busId of busIds) {
        const bus = busData.get(busId);
        if (!bus) continue;

        // Realistic directional movement
        if (bus.speed > 0) {
            // Randomly change heading slightly (turns)
            bus.heading += (Math.random() - 0.5) * 0.2;

            // Step size based on speed (approximate)
            // 1 degree ~ 111,000 meters. 
            // Speed is km/h. Interval is 3s.
            // Distance in 3s = (Speed / 3600) * 3 km = Speed / 1200 km
            // Distance in degrees = (Speed / 1200) / 111
            const step = (bus.speed / 1200) / 111;

            bus.lat += Math.cos(bus.heading) * step;
            bus.lng += Math.sin(bus.heading) * step;

            // Bound coordinates to Tunis area to avoid wandering too far
            if (bus.lat < 36.6 || bus.lat > 37.0 || bus.lng < 10.0 || bus.lng > 10.4) {
                bus.heading += Math.PI; // Turn back if out of bounds
            }

            // Fluctuating speed
            bus.speed = Math.max(15, Math.min(95, bus.speed + (Math.random() - 0.5) * 8));
        }

        // ━━━ 3. Error handling for FK violations ━━━
        try {
            await db.query(
                'INSERT INTO positions_gps (id_bus, latitude, longitude, vitesse, date_heure) VALUES (?, ?, ?, ?, NOW())',
                [bus.id, bus.lat, bus.lng, bus.speed]
            );
        } catch (err) {
            if (err.code === 'ER_NO_REFERENCED_ROW_2') {
                console.log(`\n⚠️ [SKIP] Bus #${bus.id} not found in DB — skipping`);
                // Remove invalid busId from simulation list
                busIds = busIds.filter(id => id !== bus.id);
                busData.delete(bus.id);
            } else {
                console.error(`\n❌ [GPS-DB] Error: ${err.message}`);
            }
        }

        // ━━━ 2. Use real immatriculation for logging ━━━
        sendUpdate(bus);
    }
}

async function main() {
    console.log('🚀 [GPS-SIM] Starting Simulator...');
    
    try {
        db = await mysql.createConnection(dbConfig);
        
        busIds = await getActiveBusIds();
        
        // ━━━ 4. Startup validation log ━━━
        console.log(`🚌 [GPS-SIM] Simulating ${busIds.length} buses: IDs [${busIds.join(', ')}]`);

        // ━━━ 5. Refresh interval for bus IDs (5 minutes) ━━━
        setInterval(async () => {
            busIds = await getActiveBusIds();
            console.log(`\n🔄 [GPS-SIM] Refreshed bus list: [${busIds.join(', ')}]`);
        }, 5 * 60 * 1000);

        // Simulation loop
        setInterval(moveBuses, INTERVAL);
        moveBuses();

    } catch (err) {
        console.error(`💥 [GPS-SIM] Connection failed: ${err.message}`);
        process.exit(1);
    }
}

main();
