'use strict';

require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function testGemini() {
    console.log('📡 [AI TEST] Checking Gemini API Key...');
    
    if (!process.env.GEMINI_API_KEY) {
        console.error('❌ Missing GEMINI_API_KEY in .env!');
        process.exit(1);
    }

    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        console.log('🧠 [AI TEST] Sending test prompt: "Hello, say GeoBus is live!"');
        const result = await model.generateContent("Hello, say GeoBus is live!");
        const response = await result.response;
        const text = response.text();

        console.log('✅ [AI SUCCESS] Gemini responded:', text);
    } catch (err) {
        console.error('💥 [AI CRASH] Gemini error detected:', err.message);
        if (err.message.includes('API_KEY_INVALID')) {
            console.error('💡 [TIP] Your API Key seems invalid or expired.');
        } else if (err.message.includes('quota')) {
            console.error('💡 [TIP] You hit the free tier quota.');
        }
    } finally {
        process.exit(0);
    }
}

testGemini();
