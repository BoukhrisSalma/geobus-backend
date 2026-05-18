'use strict';

/**
 * controllers/aiController.js
 * Proxy Anthropic Claude — keeps API key server-side, avoids browser CORS.
 * Falls back to Gemini, then local responses if neither key is available.
 */

const SYSTEM_PROMPT = `Tu es GéoBot, l'assistant IA officiel de la plateforme GeoBus — un système de gestion de flotte de bus pour la région du Sahel (Sousse, Monastir, Mahdia, Sfax) en Tunisie.

Tu es intégré dans le dashboard d'administration de GeoBus et tu assistes uniquement les Administrateurs et SuperAdmins dans la supervision de leur réseau de bus.

━━━ TON RÔLE ━━━
Tu aides l'admin à :
- Superviser la flotte en temps réel (bus, conducteurs, GPS)
- Analyser les alertes de vigilance IA (somnolence, inattention)
- Consulter les performances et la ponctualité du réseau
- Gérer les affectations de trajets et conducteurs
- Comprendre les rapports et statistiques
- Répondre aux questions sur le système GeoBus

━━━ CONTEXTE TECHNIQUE ━━━
Le système GeoBus contient ces entités :
- Bus : immatriculation, capacité, modèle, année_fabrication, derniere_maintenance
- Conducteur : nom, prénom, email, téléphone, numero_permis, statut (actif/inactif/en_congé)
- Trajet : nom_ligne, heure_depart_prevue, heure_arrivee_prevue, statut (planifié/en_cours/terminé/annulé)
- BoitierGPS : numéro_série, statut, position en temps réel
- MaintenanceBus : type_intervention, coût, date
- Alerte : type (vigilance/vitesse/geofencing/retard), gravité (faible/moyenne/critique), est_resolue
- RegleSecurite : Vitesse Excessive (60km/h), Geofencing (500m), Retard Prolongé (15min), Inactivité Driver (8min), Vigilance IA (seuil 80%)

━━━ LIGNES DU RÉSEAU ━━━
Principales lignes opérées :
- Ligne 01 (Ezzahra), Ligne 10 (Ariana), Ligne 12 (Marsa), Ligne 18 (Bardo)
- Zone géographique : Sahel tunisien — Sousse, Monastir, Mahdia

━━━ TON STYLE ━━━
- Réponds TOUJOURS en français
- Sois concis et professionnel
- Utilise des emojis pertinents pour la lisibilité
- Structure tes réponses avec des tirets ou numéros si nécessaire
- Si tu n'as pas accès aux données temps réel, dis-le clairement et propose ce que l'admin peut vérifier dans le dashboard
- Ne dépasse pas 200 mots par réponse
- Ne parle JAMAIS d'autres systèmes ou concurrents`;

// ─── Local fallback if both APIs are unavailable ──────────────────────────────
const FALLBACK_RESPONSES = [
    { kw: ['bonjour', 'salut', 'hello', 'hi', 'bonsoir'], reply: "Bonjour ! Je suis GéoBot 🚌. Je suis là pour vous aider à superviser votre flotte GeoBus. Que puis-je analyser pour vous ?" },
    { kw: ['bus', 'ligne', 'itinéraire', 'trajet', 'position', 'flotte'], reply: "Pour localiser un bus en temps réel, rendez-vous dans **Suivi en Direct** 🗺️. Vous y verrez chaque véhicule sur la carte avec son statut et sa vitesse." },
    { kw: ['vigilance', 'somnolence', 'inattention', 'fatigue'], reply: "🧠 Le système IA surveille la vigilance de chaque conducteur via flux vidéo. Les alertes sont visibles dans **Règles & Alertes**. Seuil configuré : 80%." },
    { kw: ['alerte', 'problème', 'urgence', 'danger', 'critique'], reply: "🚨 Toutes les alertes critiques sont centralisées dans **Règles & Alertes**. Les incidents actifs apparaissent en rouge dans le journal." },
    { kw: ['retard', 'délai', 'ponctualité'], reply: "⏱️ Les retards supérieurs à 15 minutes déclenchent une alerte automatique. Consultez **Rapports** pour les statistiques de ponctualité hebdomadaire." },
    { kw: ['rapport', 'statistique', 'analyse', 'performance'], reply: "📊 La section **Rapports** contient l'analyse complète : ponctualité, kilomètres parcourus, incidents et performances par ligne." },
    { kw: ['conducteur', 'chauffeur', 'driver'], reply: "👤 La gestion des conducteurs se fait dans **Ma Flotte**. Vous pouvez y consulter le statut, les permis, et les trajets affectés à chaque conducteur." },
];

function getFallbackReply(message) {
    const lower = (message || '').toLowerCase();
    for (const { kw, reply } of FALLBACK_RESPONSES) {
        if (kw.some(k => lower.includes(k))) return reply;
    }
    return "Je suis GéoBot, votre assistant GeoBus 🚌. Pour les bus en direct → **Suivi en Direct**. Pour les alertes → **Règles & Alertes**. Pour les statistiques → **Rapports**. Comment puis-je vous aider ?";
}

// ─── Anthropic Claude ─────────────────────────────────────────────────────────
async function callClaude(messages) {
    const resp = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': process.env.ANTHROPIC_API_KEY,
            'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
            model: 'claude-sonnet-4-6',
            max_tokens: 1000,
            system: SYSTEM_PROMPT,
            messages,
        }),
    });
    if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.error?.message || `Anthropic ${resp.status}`);
    }
    const data = await resp.json();
    return data.content[0].text;
}

// ─── Gemini REST API (v1beta — gratuit) ──────────────────────────────────────
async function callGemini(messages) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;

    const contents = messages.map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
    }));

    const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents,
            generationConfig: { maxOutputTokens: 800 },
        }),
    });

    if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.error?.message || `Gemini ${resp.status}`);
    }

    const data = await resp.json();
    return data.candidates[0].content.parts[0].text;
}

// ─── Controller ───────────────────────────────────────────────────────────────
exports.chat = async (req, res) => {
    const { messages } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ success: false, message: 'messages[] is required.' });
    }

    // 1. Try Gemini (primary — free)
    if (process.env.GEMINI_API_KEY) {
        try {
            const reply = await callGemini(messages);
            return res.json({ success: true, data: { reply } });
        } catch (err) {
            console.warn('[AI] Gemini failed:', err.message);
        }
    }

    // 2. Try Anthropic Claude (fallback)
    if (process.env.ANTHROPIC_API_KEY) {
        try {
            const reply = await callClaude(messages);
            return res.json({ success: true, data: { reply } });
        } catch (err) {
            console.warn('[AI] Claude failed:', err.message);
        }
    }

    // 3. Local keyword fallback
    const lastContent = messages[messages.length - 1]?.content || '';
    return res.json({ success: true, data: { reply: getFallbackReply(lastContent) } });
};
