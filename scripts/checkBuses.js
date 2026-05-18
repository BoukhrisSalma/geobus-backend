const mysql = require('mysql2/promise');
require('dotenv').config();

async function check() {
    const conn = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });
    
    const [buses] = await conn.execute('SELECT * FROM bus');
    console.log('BUSES IN DB:', buses.length);
    buses.forEach(b => console.log(`- ${b.immatriculation} (ID: ${b.id_bus}, GPS: ${b.id_gps})`));
    
    await conn.end();
}

check().catch(console.error);
