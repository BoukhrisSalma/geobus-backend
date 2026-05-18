'use strict';

/**
 * middlewares/uploadMiddleware.js
 * Multer configuration for profile photo uploads.
 * - Accepts only images (jpg, jpeg, png, webp)
 * - Max 5 MB
 * - Saves to /uploads/profiles/
 * - Filename: profile_<userId>_<timestamp>.<ext>
 */

const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure upload directory exists
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads', 'profiles');
if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const userId = req.user?.sub || 'unknown';
        const filename = `profile_${userId}_${Date.now()}${ext}`;
        cb(null, filename);
    },
});

const fileFilter = (_req, file, cb) => {
    const ALLOWED = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED.includes(ext)) {
        cb(null, true);
    } else {
        cb(new Error('Seuls les fichiers image sont acceptés (jpg, jpeg, png, webp).'), false);
    }
};

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB max as requested
});

module.exports = upload;
