import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import { dbHelpers } from '../models/database.js';
import { analyzeUploadedAd } from '../services/adAnalysis.js';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads/'));
  },
  filename: (req, file, cb) => {
    const uniqueId = uuidv4();
    const ext = path.extname(file.originalname);
    cb(null, `${uniqueId}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  // Accept images and videos
  if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image and video files are allowed!'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB limit
  }
});

// Upload ad for analysis
router.post('/ad', upload.single('adFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { industry, performanceNotes } = req.body;
    const fileType = req.file.mimetype.startsWith('image/') ? 'image' : 'video';

    // Save file info to database
    const result = await dbHelpers.run(`
      INSERT INTO uploaded_ads (
        filename, original_name, file_type, file_path, file_size, 
        industry, performance_notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      req.file.filename,
      req.file.originalname,
      fileType,
      req.file.path,
      req.file.size,
      industry || null,
      performanceNotes || null
    ]);

    // Analyze the uploaded ad
    try {
      const analysis = await analyzeUploadedAd(req.file, industry, performanceNotes);
      
      // Update database with analysis results
      await dbHelpers.run(`
        UPDATE uploaded_ads 
        SET analysis_data = ?, style_tags = ? 
        WHERE id = ?
      `, [
        JSON.stringify(analysis.analysisData),
        JSON.stringify(analysis.styleTags),
        result.id
      ]);

      res.json({
        success: true,
        fileId: result.id,
        filename: req.file.filename,
        analysis: analysis
      });
    } catch (analysisError) {
      console.error('Analysis failed:', analysisError);
      // Still return success for upload, but note analysis failed
      res.json({
        success: true,
        fileId: result.id,
        filename: req.file.filename,
        analysisError: 'Analysis failed, but file uploaded successfully'
      });
    }
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to upload file' });
  }
});

// Upload multiple ads
router.post('/ads/batch', upload.array('adFiles', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const { industry, performanceNotes } = req.body;
    const results = [];

    for (const file of req.files) {
      try {
        const fileType = file.mimetype.startsWith('image/') ? 'image' : 'video';
        
        // Save file info to database
        const dbResult = await dbHelpers.run(`
          INSERT INTO uploaded_ads (
            filename, original_name, file_type, file_path, file_size, 
            industry, performance_notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
          file.filename,
          file.originalname,
          fileType,
          file.path,
          file.size,
          industry || null,
          performanceNotes || null
        ]);

        // Analyze the uploaded ad
        try {
          const analysis = await analyzeUploadedAd(file, industry, performanceNotes);
          
          // Update database with analysis results
          await dbHelpers.run(`
            UPDATE uploaded_ads 
            SET analysis_data = ?, style_tags = ? 
            WHERE id = ?
          `, [
            JSON.stringify(analysis.analysisData),
            JSON.stringify(analysis.styleTags),
            dbResult.id
          ]);

          results.push({
            fileId: dbResult.id,
            filename: file.filename,
            originalName: file.originalname,
            analysis: analysis,
            success: true
          });
        } catch (analysisError) {
          console.error(`Analysis failed for ${file.filename}:`, analysisError);
          results.push({
            fileId: dbResult.id,
            filename: file.filename,
            originalName: file.originalname,
            success: true,
            analysisError: 'Analysis failed'
          });
        }
      } catch (fileError) {
        console.error(`Failed to process ${file.filename}:`, fileError);
        results.push({
          filename: file.filename,
          originalName: file.originalname,
          success: false,
          error: fileError.message
        });
      }
    }

    res.json({
      success: true,
      totalFiles: req.files.length,
      results: results
    });
  } catch (error) {
    console.error('Batch upload error:', error);
    res.status(500).json({ error: 'Failed to upload files' });
  }
});

// Get uploaded ads list
router.get('/ads', async (req, res) => {
  try {
    const { industry, limit = 50, offset = 0 } = req.query;
    
    let sql = 'SELECT * FROM uploaded_ads';
    let params = [];
    
    if (industry) {
      sql += ' WHERE industry = ?';
      params.push(industry);
    }
    
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const ads = await dbHelpers.query(sql, params);
    
    // Parse JSON fields
    const processedAds = ads.map(ad => ({
      ...ad,
      analysis_data: ad.analysis_data ? JSON.parse(ad.analysis_data) : null,
      style_tags: ad.style_tags ? JSON.parse(ad.style_tags) : []
    }));

    res.json(processedAds);
  } catch (error) {
    console.error('Error fetching ads:', error);
    res.status(500).json({ error: 'Failed to fetch ads' });
  }
});

// Get specific uploaded ad
router.get('/ads/:id', async (req, res) => {
  try {
    const ad = await dbHelpers.get(
      'SELECT * FROM uploaded_ads WHERE id = ?', 
      [req.params.id]
    );

    if (!ad) {
      return res.status(404).json({ error: 'Ad not found' });
    }

    // Parse JSON fields
    const processedAd = {
      ...ad,
      analysis_data: ad.analysis_data ? JSON.parse(ad.analysis_data) : null,
      style_tags: ad.style_tags ? JSON.parse(ad.style_tags) : []
    };

    res.json(processedAd);
  } catch (error) {
    console.error('Error fetching ad:', error);
    res.status(500).json({ error: 'Failed to fetch ad' });
  }
});

// Delete uploaded ad
router.delete('/ads/:id', async (req, res) => {
  try {
    const ad = await dbHelpers.get(
      'SELECT * FROM uploaded_ads WHERE id = ?', 
      [req.params.id]
    );

    if (!ad) {
      return res.status(404).json({ error: 'Ad not found' });
    }

    // Delete file from filesystem
    import('fs').then(fs => {
      if (fs.existsSync(ad.file_path)) {
        fs.unlinkSync(ad.file_path);
      }
    });

    // Delete from database
    await dbHelpers.run('DELETE FROM uploaded_ads WHERE id = ?', [req.params.id]);

    res.json({ success: true, message: 'Ad deleted successfully' });
  } catch (error) {
    console.error('Error deleting ad:', error);
    res.status(500).json({ error: 'Failed to delete ad' });
  }
});

export default router;