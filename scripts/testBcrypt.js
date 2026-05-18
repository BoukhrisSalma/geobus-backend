const bcrypt = require('bcryptjs');

async function test() {
    const isVal = await bcrypt.compare('admin123', '$2a$10$1BNZoBd1CuOWvX2vR6/Jc.TxwAcMSYtUrhAq3TE0dTH92XMDxpPZS');
    console.log('Is valid?', isVal);
}
test();
