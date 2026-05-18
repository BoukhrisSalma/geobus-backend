'use strict';

async function testApi() {
    try {
        const loginRes = await fetch('http://localhost:3000/api/v1/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'superadmin@geobus.io', mot_de_passe: 'admin123' })
        });

        const loginData = await loginRes.json();
        const token = loginData.data.token;

        const res1 = await fetch('http://localhost:3000/api/v1/conducteurs', { headers: { Authorization: `Bearer ${token}` } });
        console.log('Conducteurs:', await res1.json());

        const res2 = await fetch('http://localhost:3000/api/v1/buses', { headers: { Authorization: `Bearer ${token}` } });
        console.log('Buses (buses):', await res2.json());

        const res3 = await fetch('http://localhost:3000/api/v1/bus', { headers: { Authorization: `Bearer ${token}` } });
        console.log('Buses (bus):', await res3.json());
    } catch (err) {
        console.error('Error:', err.message);
    }
}

testApi();
