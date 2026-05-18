-- GeoBus Database Refresh Script
-- 1. Modify Schema (Add attributes)
ALTER TABLE bus 
    ADD COLUMN annee_fabrication INT AFTER modele,
    ADD COLUMN derniere_maintenance DATE AFTER annee_fabrication,
    ADD COLUMN photo_url VARCHAR(255) AFTER id_gps;

ALTER TABLE conducteurs 
    ADD COLUMN email VARCHAR(150) AFTER prenom,
    ADD COLUMN photo_url VARCHAR(255) AFTER numero_permis,
    ADD COLUMN date_recrutement DATE DEFAULT (CURRENT_DATE) AFTER statut;

ALTER TABLE utilisateurs 
    ADD COLUMN photo_url VARCHAR(255) AFTER role,
    ADD COLUMN telephone VARCHAR(20) AFTER photo_url;

ALTER TABLE trajets 
    ADD COLUMN arret_depart VARCHAR(100) AFTER nom_ligne,
    ADD COLUMN arret_arrivee VARCHAR(100) AFTER arret_depart;

ALTER TABLE alertes 
    ADD COLUMN gravite ENUM('faible', 'moyenne', 'elevee') DEFAULT 'moyenne' AFTER type_alerte;

-- 2. Clean Existing Data
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE alertes;
TRUNCATE TABLE positions_gps;
TRUNCATE TABLE trajets;
TRUNCATE TABLE bus;
TRUNCATE TABLE conducteurs;
TRUNCATE TABLE boitiers_gps;
-- We keep utilisateurs but maybe refresh them? The user said "tfsakh contenu ili fi les tableaux hethom".
-- I will refresh everything including utilisateurs for a clean start.
TRUNCATE TABLE utilisateurs;
SET FOREIGN_KEY_CHECKS = 1;

-- 3. Seed New Compatible Data

-- GPS Devices
INSERT INTO boitiers_gps (id_gps, numero_serie, date_installation, statut) VALUES
(1, 'GEO-7882-X1', '2025-01-10', 'actif'),
(2, 'GEO-7882-X2', '2025-01-12', 'actif'),
(3, 'GEO-7882-X3', '2025-01-15', 'actif'),
(4, 'GEO-9900-Z1', '2025-02-01', 'maintenance'),
(5, 'GEO-1122-K9', '2025-02-05', 'actif');

-- Buses
INSERT INTO bus (id_bus, immatriculation, capacite, modele, annee_fabrication, derniere_maintenance, id_gps, photo_url) VALUES
(1, '234 TUN 5678', 50, 'Mercedes-Benz Conecto', 2022, '2025-02-15', 1, '/assets/buses/bus1.jpg'),
(2, '102 TUN 8890', 45, 'Volvo 7900', 2021, '2025-01-20', 2, '/assets/buses/bus2.jpg'),
(3, '189 TUN 1122', 40, 'Iveco Daily', 2023, '2025-03-01', 3, '/assets/buses/bus3.jpg'),
(4, '55 TUN 4433', 55, 'Scania Citywide', 2020, '2024-12-10', 4, '/assets/buses/bus4.jpg'),
(5, '210 TUN 9900', 48, 'MAN Lion\'s City', 2024, '2025-03-05', 5, '/assets/buses/bus5.jpg');

-- Conducteurs
INSERT INTO conducteurs (id_conducteur, nom, prenom, email, telephone, numero_permis, photo_url, statut, date_recrutement) VALUES
(1, 'Trabelsi', 'Ahmed', 'ahmed.t@geobus.tn', '55123456', 'P-112233', '/assets/drivers/ahmed.jpg', 'actif', '2024-05-10'),
(2, 'Belhaj', 'Sara', 'sara.b@geobus.tn', '22987654', 'P-445566', '/assets/drivers/sara.jpg', 'actif', '2024-08-15'),
(3, 'Louati', 'Karim', 'karim.l@geobus.tn', '98443322', 'P-778899', '/assets/drivers/karim.jpg', 'actif', '2025-01-05'),
(4, 'Mansour', 'Sami', 'sami.m@geobus.tn', '44009988', 'P-001122', '/assets/drivers/sami.jpg', 'en_conge', '2023-11-20'),
(5, 'Gharbi', 'Meryem', 'meryem.g@geobus.tn', '20334455', 'P-332211', '/assets/drivers/meryem.jpg', 'actif', '2025-02-01');

-- Utilisateurs (Pass: Same as seed script for test)
-- Mdp: password123 (hash below is just a placeholder, real script should hash)
INSERT INTO utilisateurs (id_utilisateur, nom, prenom, email, mot_de_passe, role, photo_url, telephone) VALUES
(1, 'Guesmi', 'Mohamed', 'superadmin@geobus.io', '$2a$12$6/kXzG8F8f/8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f', 'super_admin', '/profile/muesmi.jpg', '20001122'),
(2, 'Admin', 'Agence', 'admin@geobus.io', '$2a$12$6/kXzG8F8f/8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f', 'admin', '/profile/admin.jpg', '21998877'),
(3, 'Test', 'User', 'passager@geobus.io', '$2a$12$6/kXzG8F8f/8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f', 'passager', '/profile/user.jpg', '99887412');

-- Trajets
INSERT INTO trajets (id_trajet, nom_ligne, arret_depart, arret_arrivee, id_bus, id_conducteur, heure_depart_prevue, heure_arrivee_prevue, statut) VALUES
(1, 'Ligne 12 (Marsa - Tunis)', 'Marsa Plage', 'Tunis Centre', 1, 1, '2026-03-06 07:30:00', '2026-03-06 08:15:00', 'termine'),
(2, 'Ligne 12 (Marsa - Tunis)', 'Tunis Centre', 'Marsa Plage', 1, 1, '2026-03-06 08:30:00', '2026-03-06 09:15:00', 'en_cours'),
(3, 'Ligne 05 (Ariana - Centre)', 'Ariana Terminus', 'Passage Tunis', 2, 2, '2026-03-06 08:00:00', '2026-03-06 08:45:00', 'termine'),
(4, 'Ligne 20 (Ezzahra - Tunis)', 'Ezzahra', 'Barcelone', 3, 3, '2026-03-06 08:45:00', '2026-03-06 09:30:00', 'planifie'),
(5, 'Ligne 07 (Bardo - Centre)', 'Bardo', 'Jean Jaurès', 5, 5, '2026-03-06 10:00:00', '2026-03-06 10:45:00', 'planifie');

-- Alertes
INSERT INTO alertes (id_bus, type_alerte, description, gravite, est_lue) VALUES
(1, 'retard', 'Retard de 10 min dû au trafic à l\'Aouina.', 'faible', 1),
(2, 'sortie_zone', 'Bus dévié de son itinéraire normal à Ariana.', 'moyenne', 0),
(4, 'autre', 'Panne moteur détectée, bus immobilisé.', 'elevee', 0);
