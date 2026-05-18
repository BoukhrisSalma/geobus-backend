const nodemailer = require('nodemailer');
require('dotenv').config();

// Configuration du transporteur d'email
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

/**
 * Envoie un email de réinitialisation de mot de passe.
 * @param {string} to - L'adresse email de destination.
 * @param {string} code - Le code de réinitialisation à 6 chiffres.
 */
const sendResetPasswordEmail = async (to, code) => {
    try {
        const mailOptions = {
            from: `"GeoBus Support" <${process.env.EMAIL_USER}>`,
            to,
            subject: 'Code de réinitialisation de mot de passe - GeoBus',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
                    <h2 style="color: #2D3748; text-align: center;">Réinitialisation de mot de passe</h2>
                    <p style="color: #4A5568; font-size: 16px;">Bonjour,</p>
                    <p style="color: #4A5568; font-size: 16px;">Vous avez demandé à réinitialiser votre mot de passe pour l'application GeoBus. Voici votre code de vérification :</p>
                    <div style="background-color: #F7FAFC; padding: 15px; text-align: center; border-radius: 6px; margin: 20px 0;">
                        <span style="font-size: 24px; font-weight: bold; color: #3182CE; letter-spacing: 5px;">${code}</span>
                    </div>
                    <p style="color: #4A5568; font-size: 16px;">Ce code est valide pendant 15 minutes.</p>
                    <p style="color: #4A5568; font-size: 14px;">Si vous n'avez pas demandé de réinitialisation, veuillez ignorer cet email.</p>
                    <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;" />
                    <p style="color: #A0AEC0; font-size: 12px; text-align: center;">L'équipe GeoBus</p>
                </div>
            `
        };

        const info = await transporter.sendMail(mailOptions);
        console.log(`✅ Email envoyé avec succès: ${info.messageId}`);
        return true;
    } catch (error) {
        console.error('❌ Erreur lors de l\'envoi de l\'email:', error);
        return false;
    }
};

module.exports = {
    sendResetPasswordEmail
};
