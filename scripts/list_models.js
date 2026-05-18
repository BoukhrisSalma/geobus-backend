const API_KEY = "AIzaSyCJ7UHRSMwwozZt-1X-QA_Zc3MG9A4_C0U";

async function listAvailableModels() {
    // Essayer les deux versions de l'API
    for (const version of ['v1', 'v1beta']) {
        try {
            const resp = await fetch(`https://generativelanguage.googleapis.com/${version}/models?key=${API_KEY}`);
            const data = await resp.json();
            if (data.models) {
                console.log(`=== Modèles disponibles (${version}) ===`);
                data.models.forEach(m => console.log(` - ${m.name} | ${m.supportedGenerationMethods?.join(', ')}`));
                return;
            } else {
                console.log(`${version} error:`, JSON.stringify(data));
            }
        } catch (e) {
            console.log(`${version} erreur réseau:`, e.message);
        }
    }
}

listAvailableModels();
