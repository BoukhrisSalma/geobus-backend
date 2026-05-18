'use strict';

require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function listModels() {
    console.log('📡 [AI LIST] Requesting available models...');
    
    if (!process.env.GEMINI_API_KEY) {
        console.error('❌ Missing GEMINI_API_KEY!');
        process.exit(1);
    }

    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        // On essaye de lister les modèles v1
        const models = await genAI.getGenerativeModel({ model: "gemini-pro" }); 
        console.log('🧠 [AI TEST] Key is active. Let\'s try gemini-pro (v1 standard)...');
        
        const result = await models.generateContent("Say hello!");
        const response = await result.response;
        console.log('✅ [AI SUCCESS] Gemini Pro responded:', response.text());
        console.log('💡 RECOMMANDATION: Use "gemini-pro" as AI_MODEL.');

    } catch (err) {
        console.error('💥 [AI ERROR] Access failed:', err.message);
        
        // Tentative de secours avec v1beta explicitement si v1 échoue
        try {
            console.log('🔄 [AI RETRY] Trying with gemini-1.5-flash + v1beta...');
            const genAIBeta = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
            const modelBeta = genAIBeta.getGenerativeModel({ model: "gemini-1.5-flash" }, { apiVersion: 'v1beta' });
            const res = await modelBeta.generateContent("Hello!");
            console.log('✅ [AI SUCCESS] Gemini 1.5 Flash (v1beta) reached:', res.response.text());
        } catch (err2) {
            console.error('💥 [AI TOTAL CRASH] All modes failed:', err2.message);
        }
    } finally {
        process.exit(0);
    }
}

listModels();
