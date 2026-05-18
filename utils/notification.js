'use strict';

const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

const send = async (mailOptions) => {
    try {
        const info = await transporter.sendMail(mailOptions);
        console.log(`📧 Email envoyé: ${info.messageId}`);
    } catch (err) {
        console.error('❌ [EMAIL ERROR]', err.message);
    }
};

const sendSecurityAlert = async ({ type, bus_id, value, threshold, description }) => {
    const timestamp = new Date().toLocaleString('fr-FR');
    const adminEmail = process.env.EMAIL_USER;

    console.log(`\n📢 [GÉO-SÉCURITÉ - ${timestamp}] ALERTE: ${type} | Bus #${bus_id} | Valeur: ${value}`);

    await send({
        from: `"GeoBus Security" <${adminEmail}>`,
        to: adminEmail,
        subject: `🚨 ALERTE SÉCURITÉ : ${type} - Bus #${bus_id}`,
        html: `
            <div style="font-family: Arial, sans-serif; border: 2px solid #ef4444; padding: 20px; border-radius: 10px; background-color: #fffafb;">
                <h2 style="color: #ef4444; margin-top: 0;">🚨 Alerte de Sécurité Critique</h2>
                <p>Le moteur d'intelligence artificielle GeoBus a détecté une anomalie critique.</p>
                <hr style="border: 0; border-top: 1px solid #fee2e2;">
                <p><strong>Type d'alerte :</strong> <span style="color: #ef4444; font-weight: bold;">${type}</span></p>
                <p><strong>Bus Concerné :</strong> Bus #${bus_id}</p>
                <p><strong>Rapport IA :</strong> ${description}</p>
                <p><strong>Heure de détection :</strong> ${timestamp}</p>
                <hr style="border: 0; border-top: 1px solid #fee2e2;">
                <p style="font-size: 0.9em; color: #7f1d1d; background: #fee2e2; padding: 10px; border-radius: 5px;">
                    <strong>Action requise :</strong> Veuillez contacter le conducteur ou vérifier la position GPS immédiatement.
                </p>
                <p style="font-size: 0.8em; color: #999; text-align: center;">Généré par GeoBus SaaS Engine</p>
            </div>
        `
    });
};

const sendWelcomeEmail = async ({ to, name, role, password }) => {
    const loginUrl = 'http://localhost:5173/login';

    await send({
        from: `"GeoBus Admin" <${process.env.EMAIL_USER}>`,
        to,
        subject: `🎨 Bienvenue sur GeoBus - Votre accès ${role}`,
        html: `
            <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #fcfaf2; padding: 40px; border-radius: 15px; border: 1px solid #d4af37;">
                <div style="text-align: center; margin-bottom: 30px;">
                    <h1 style="color: #d4af37; margin: 0; font-size: 28px;">GÉOBUS</h1>
                    <p style="color: #666; margin: 5px 0;">SaaS Fleet Management Solutions</p>
                </div>
                <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 4px 15px rgba(0,0,0,0.05);">
                    <h2 style="color: #333; margin-top: 0;">Bonjour ${name},</h2>
                    <p style="color: #555;">Votre compte <strong>${role}</strong> a été créé avec succès.</p>
                    <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; border-left: 4px solid #d4af37; margin: 20px 0;">
                        <p><strong>Email :</strong> ${to}</p>
                        <p><strong>Mot de passe :</strong> ${password}</p>
                    </div>
                    <div style="text-align: center;">
                        <a href="${loginUrl}" style="background-color: #d4af37; color: white; padding: 12px 30px; text-decoration: none; border-radius: 25px; font-weight: bold; display: inline-block;">Accéder au Dashboard</a>
                    </div>
                </div>
            </div>
        `
    });
};

const sendAccountStatusEmail = async ({ to, name, isActive }) => {
    const statusText = isActive ? 'ACTIVÉ' : 'DÉSACTIVÉ';
    const statusColor = isActive ? '#10b981' : '#ef4444';

    await send({
        from: `"GeoBus Support" <${process.env.EMAIL_USER}>`,
        to,
        subject: `ℹ️ Votre compte GeoBus a été ${statusText}`,
        html: `
            <div style="font-family: sans-serif; padding: 30px; border: 1px solid #ddd; border-radius: 10px;">
                <h2 style="color: ${statusColor};">Mise à jour de votre compte</h2>
                <p>Bonjour ${name},</p>
                <p>Le statut de votre compte a été mis à jour : <strong style="color: ${statusColor};">${statusText}</strong>.</p>
            </div>
        `
    });
};

module.exports = { sendSecurityAlert, sendWelcomeEmail, sendAccountStatusEmail };
