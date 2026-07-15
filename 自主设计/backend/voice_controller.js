/**
 * Voice Diagnosis API Controller
 * Simulates ESP32 cough sound upload flow
 */

const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { pool } = require('./db');
const { authenticateToken } = require('./jwt');

const router = express.Router();

// Ensure upload directory exists
const UPLOAD_DIR = path.join(__dirname, '../uploads/voice');
if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Multer config
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        const filename = `voice_${Date.now()}_${uuidv4().substring(0, 8)}${ext}`;
        cb(null, filename);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 20 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowedExts = ['.wav', '.mp3', '.m4a', '.ogg', '.webm'];
        const ext = path.extname(file.originalname).toLowerCase();
        if (allowedExts.includes(ext)) cb(null, true);
        else cb(new Error('Unsupported audio format'));
    }
});

// Simulated AI analysis function
function simulateAnalysis(gender, age) {
    const symptoms = ['Cough', 'Phlegm', 'Shortness of breath', 'Chest tightness', 'Dry throat'];
    const constitutions = ['Phlegm-Dampness', 'Qi-Deficiency', 'Yin-Deficiency', 'Damp-Heat', 'Normal'];
    
    const selectedSymptoms = [];
    const count = Math.floor(Math.random() * 3) + 1;
    for (let i = 0; i < count; i++) {
        const s = symptoms[Math.floor(Math.random() * symptoms.length)];
        if (!selectedSymptoms.includes(s)) selectedSymptoms.push(s);
    }
    
    const coughFeatures = {
        frequency: 150 + Math.random() * 100,
        duration: 0.5 + Math.random() * 1.5,
        intensity: 60 + Math.random() * 30,
        intervals: 1 + Math.random() * 3
    };
    
    const tqs = {
        total: 60 + Math.random() * 30,
        tongueQuality: 15 + Math.random() * 10,
        tongueCoating: 12 + Math.random() * 10,
        tongueShape: 8 + Math.random() * 8,
        pulseQuality: 10 + Math.random() * 10
    };
    
    return {
        symptoms: selectedSymptoms,
        constitution: constitutions[Math.floor(Math.random() * constitutions.length)],
        coughFeatures,
        tqs,
        confidence: 0.75 + Math.random() * 0.2,
        aiModel: 'VoiceDiagnosis-v1.0'
    };
}

// POST /analyze - Analyze voice (simulated AI)
async function analyze(req, res) {
    try {
        const { gender, age, audioDuration } = req.body;
        if (!gender || !age) {
            return res.status(400).json({ code: 400, message: 'Gender and age required' });
        }
        
        await new Promise(r => setTimeout(r, 1000));
        const result = simulateAnalysis(gender, age);
        
        return res.json({
            code: 200,
            message: 'Analysis complete',
            data: {
                audioId: uuidv4(),
                duration: audioDuration || 10,
                result
            }
        });
    } catch (error) {
        console.error('Analysis error:', error);
        return res.status(500).json({ code: 500, message: 'Server error' });
    }
}

// POST /upload - Upload audio file
async function uploadAudio(req, res) {
    try {
        upload.single('audio')(req, res, async (err) => {
            if (err) return res.status(400).json({ code: 400, message: err.message });
            if (!req.file) return res.status(400).json({ code: 400, message: 'No file uploaded' });
            
            const { gender, age } = req.body;
            const audioId = uuidv4();
            
            try {
                if (pool) {
                    await pool.query(
                        'INSERT INTO voice_records (user_id, audio_id, audio_path, gender, age, status) VALUES (?, ?, ?, ?, ?, ?)',
                        [req.userId, audioId, `/uploads/voice/${req.file.filename}`, gender, parseInt(age), 'uploaded']
                    );
                }
            } catch (dbError) {
                console.warn('DB warning:', dbError.message);
            }
            
            return res.json({
                code: 200,
                message: 'Upload successful',
                data: { audioId, audioPath: `/uploads/voice/${req.file.filename}`, recordId: 1 }
            });
        });
    } catch (error) {
        return res.status(500).json({ code: 500, message: 'Upload error' });
    }
}

// GET /analyze/:audioId - Get analysis status
async function getAnalyzeStatus(req, res) {
    const progress = Math.min(100, Math.floor(Math.random() * 30) + 70);
    if (progress < 100) {
        return res.json({ code: 200, message: 'Analyzing', data: { status: 'analyzing', progress } });
    }
    const result = simulateAnalysis(req.query.gender, req.query.age);
    return res.json({ code: 200, message: 'Complete', data: { status: 'completed', progress: 100, result } });
}

// POST /save - Save diagnosis result
async function saveDiagnosis(req, res) {
    try {
        const { audioId, gender, age, duration, analysisResult } = req.body;
        if (!analysisResult) {
            return res.status(400).json({ code: 400, message: 'Analysis result required' });
        }
        
        let recordId = null;
        try {
            if (pool) {
                const [result] = await pool.query(
                    `INSERT INTO voice_records (user_id, audio_id, gender, age, duration, status, created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())`,
                    [req.userId, audioId || uuidv4(), gender, parseInt(age), duration || 0, 'completed']
                );
                recordId = result.insertId;
                
                await pool.query(
                    `INSERT INTO voice_results (record_id, constitution_type, symptoms, confidence, cough_features, tqs_score, ai_model) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    [recordId, analysisResult.constitution, JSON.stringify(analysisResult.symptoms), analysisResult.confidence, JSON.stringify(analysisResult.coughFeatures), JSON.stringify(analysisResult.tqs), analysisResult.aiModel]
                );
            }
        } catch (dbError) {
            console.warn('DB save error:', dbError.message);
        }
        
        return res.json({ code: 200, message: 'Saved', data: { recordId, ...analysisResult } });
    } catch (error) {
        console.error('Save error:', error);
        return res.status(500).json({ code: 500, message: 'Save failed' });
    }
}

// GET /history - Get diagnosis history
async function getHistory(req, res) {
    try {
        const { page = 1, limit = 10 } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);
        
        let list = [];
        let total = 0;
        
        try {
            if (pool) {
                const [rows] = await pool.query(
                    `SELECT vr.*, vres.constitution_type, vres.symptoms, vres.confidence FROM voice_records vr LEFT JOIN voice_results vres ON vr.id = vres.record_id WHERE vr.user_id = ? ORDER BY vr.created_at DESC LIMIT ? OFFSET ?`,
                    [req.userId, parseInt(limit), parseInt(offset)]
                );
                const [countResult] = await pool.query('SELECT COUNT(*) as total FROM voice_records WHERE user_id = ?', [req.userId]);
                list = rows;
                total = countResult[0].total;
            }
        } catch (dbError) {
            console.warn('DB query error:', dbError.message);
        }
        
        return res.json({ code: 200, message: 'OK', data: { list, total, page: parseInt(page), limit: parseInt(limit) } });
    } catch (error) {
        console.error('History error:', error);
        return res.status(500).json({ code: 500, message: 'Query failed' });
    }
}

// Route definitions
router.post('/analyze', analyze);
router.post('/upload', uploadAudio);
router.get('/analyze/:audioId', getAnalyzeStatus);
router.post('/save', saveDiagnosis);
router.get('/history', getHistory);

module.exports = router;