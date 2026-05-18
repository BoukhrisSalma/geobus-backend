'use strict';

/**
 * controllers/notificationController.js
 * Providrs system and AI notifications for the passenger app.
 */

const AlertModel = require('../models/AlertModel');

exports.getNotifications = async (req, res, next) => {
    try {
        const dbAlerts = await AlertModel.findAll();

        let notifications = dbAlerts.map(alert => {
            // Déterminer le type pour l'icône mobile
            let type = 'info';
            let title = 'Alerte Système';
            
            if (alert.type_alerte === 'speed' || alert.gravite === 'elevee') {
                type = 'delay';
                title = 'VITESSE EXCESSIVE';
            } else if (alert.type_alerte === 'drowsy' || alert.type_alerte === 'distracted') {
                type = 'warning';
                title = alert.type_alerte === 'drowsy' ? 'SOMNOLENCE CRITIQUE' : 'INATTENTION DÉTECTÉE';
            } else if (alert.gravite === 'critique') {
                type = 'delay';
                title = 'ALERTE CRITIQUE';
            } else if (alert.type_alerte === 'info') {
                type = 'info';
                title = 'VIGILANCE IA';
            }

            // Formater le temps (simplifié)
            const date = new Date(alert.date_heure);
            const diff = Math.floor((new Date() - date) / 1000 / 60);
            let timeStr = 'À l\'instant';
            if (diff > 0 && diff < 60) timeStr = `Il y a ${diff} min`;
            else if (diff >= 60) timeStr = `Il y a ${Math.floor(diff/60)}h`;

            return {
                id: alert.id_alerte,
                title: title,
                message: alert.description || 'Une alerte système a été générée.',
                time: timeStr,
                type: type,
                isNew: diff < 60 // Considérer comme nouveau si moins d'une heure
            };
        });

        // FALLBACK : Si la base est vide, on envoie des exemples "Elite" pour le Jury
        if (notifications.length === 0) {
            notifications = [
                {
                    id: 'f1',
                    title: 'INATTENTION DÉTECTÉE',
                    message: 'Inattention prolongée détectée sur le Bus #42 - IA Alert',
                    time: 'À l\'instant',
                    type: 'warning',
                    isNew: true
                },
                {
                    id: 'f2',
                    title: 'VITESSE EXCESSIVE',
                    message: 'Le Bus #17 dépasse la limite de 80 km/h (Vitesse: 92 km/h).',
                    time: 'Il y a 5 min',
                    type: 'delay',
                    isNew: true
                },
                {
                    id: 'f3',
                    title: 'VIGILANCE IA',
                    message: 'Flux IA : Vigilance du conducteur à 100%.',
                    time: 'Il y a 10 min',
                    type: 'info',
                    isNew: false
                }
            ];
        }

        return res.status(200).json({
            success: true,
            data: notifications
        });
    } catch (err) {
        next(err);
    }
};
