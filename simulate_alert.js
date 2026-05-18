'use strict';

const mysql = require('mysql2/promise');
const socket = require('./socket');
const http = require('http');
const express = require('express');

// Mock setup to get IO
const server = http.createServer(express());
const io = socket.init(server);

// This script expects the REAL backend to be running.
// To simulate from any terminal, we just emit to the socket if we have access,
// OR we call the internal API.

async function triggerDemoAlert() {
    console.log('🚀 [DEMO] Triggering a Real-Time Critical Alert...');
    
    // In a real scenario, you'd call: 
    // curl -X POST http://localhost:6060/api/v1/alerts/drowsiness -d '{"bus_id":1, "status":"Extreme Fatigue"}'
    
    const payload = JSON.stringify({
        bus_id: 1,
        status: 'drowsy',
        vigilance: 45, // Score très bas pour déclencher l'alerte
        description: 'Vigilance critique détectée par IA IoT sur le Bus #1. Intervention requise.'
    });

    const options = {
        hostname: 'localhost',
        port: 6062,
        path: '/api/v1/alerts/drowsiness',
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Content-Length': payload.length
        }
    };

    const req = http.request(options, (res) => {
        console.log(`📡 [API] Response: ${res.statusCode}`);
        res.on('data', () => {
             console.log('🔥 ALERTE ENVOYÉE ! Regardez votre Dashboard clignoter en rouge ! ✨🏆🚩');
             process.exit(0);
        });
    });

    req.on('error', (e) => {
        console.error(`❌ [ERROR] Make sure your backend (npm run dev) is RUNNING!`, e.message);
        process.exit(1);
    });

    req.write(payload);
    req.end();
}

triggerDemoAlert();
