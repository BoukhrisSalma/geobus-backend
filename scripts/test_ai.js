const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

async function listModels() {
    try {
        const key = process.env.GEMINI_API_KEY;
        console.log('🔑 Clé:', key);
        
        // Test avec gemini-2.0-flash (le plus nouveau)
        const models = ['gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-pro'];
        
        for (const modelName of models) {
            try {
                const genAI = new GoogleGenerativeAI(key);
                const model = genAI.getGenerativeModel({ model: modelName });
                const result = await model.generateContent("Bonjour");
                const response = await result.response;
                console.log(`✅ ${modelName} FONCTIONNE! Réponse: ${response.text().substring(0, 50)}...`);
                break;
            } catch (err) {
                console.log(`❌ ${modelName}: ${err.message.substring(0, 80)}`);
            }
        }
    } catch (err) {
        console.error('Erreur générale:', err.message);
    }
}
listModels();
