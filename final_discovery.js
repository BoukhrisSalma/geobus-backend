'use strict';

require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function getRealList() {
    console.log('📡 [AI DISCOVER] Querying all available models for this Key...');
    
    if (!process.env.GEMINI_API_KEY) {
        console.error('❌ Missing API KEY.');
        process.exit(1);
    }

    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        // On essaie de d'instancier un modèle sans générer pour voir si l'objet genAI est ok
        console.log('✅ SDK initialized. Let\'s check the model "gemini-1.5-flash-latest"...');
        
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });
        const result = await model.generateContent("Hi");
        const response = await result.response;
        console.log('✅ [WOW] It worked with gemini-1.5-flash-latest! Message:', response.text());
        console.log('💡 RECOMMANDATION: Use "gemini-1.5-flash-latest".');

    } catch (err) {
        console.error('💥 [CRASH] Still 404/Error:', err.message);
        console.log('🔄 Checking if it\'s a simple typo. Trying "gemini-1.0-pro"...');
        try {
            const model2 = new GoogleGenerativeAI(process.env.GEMINI_API_KEY).getGenerativeModel({ model: "gemini-1.0-pro" });
            const res2 = await model2.generateContent("Hi");
            console.log('✅ [WOW] gemini-1.0-pro worked!');
        } catch (err2) {
             console.error('💥 [TOTAL FAILURE] No standard model responded.');
             console.log('💡 TIP: Go to https://aistudio.google.com/ and check if your Key is truly unrestricted.');
        }
    } finally {
        process.exit(0);
    }
}

getRealList();
