import express from 'express';
import { analyzeVideoUrl } from '../services/urlAnalysis.js';
import { dbHelpers } from '../models/database.js';

const router = express.Router();

// Analyze trending video from URL
router.post('/video-url', async (req, res) => {
  try {
    const { url, notes } = req.body;
    
    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    // Check if URL already exists
    const existing = await dbHelpers.get(
      'SELECT * FROM trending_videos WHERE url = ?',
      [url]
    );

    if (existing) {
      return res.json({
        success: true,
        message: 'URL already analyzed',
        videoId: existing.id,
        analysis: {
          analysisData: existing.analysis_data ? JSON.parse(existing.analysis_data) : null,
          styleElements: existing.style_elements ? JSON.parse(existing.style_elements) : []
        }
      });
    }

    // Analyze the video URL
    const analysis = await analyzeVideoUrl(url, notes);
    
    res.json({
      success: true,
      videoId: analysis.videoId,
      analysis: analysis
    });

  } catch (error) {
    console.error('URL analysis error:', error);
    res.status(500).json({ 
      error: 'Failed to analyze video URL',
      details: error.message 
    });
  }
});

// Batch analyze multiple URLs
router.post('/video-urls/batch', async (req, res) => {
  try {
    const { urls, notes } = req.body;
    
    if (!urls || !Array.isArray(urls) || urls.length === 0) {
      return res.status(400).json({ error: 'URLs array is required' });
    }

    if (urls.length > 10) {
      return res.status(400).json({ error: 'Maximum 10 URLs allowed per batch' });
    }

    const results = [];
    
    for (const url of urls) {
      try {
        // Check if URL already exists
        const existing = await dbHelpers.get(
          'SELECT * FROM trending_videos WHERE url = ?',
          [url]
        );

        if (existing) {
          results.push({
            url,
            success: true,
            message: 'Already analyzed',
            videoId: existing.id
          });
          continue;
        }

        // Analyze new URL
        const analysis = await analyzeVideoUrl(url, notes);
        results.push({
          url,
          success: true,
          videoId: analysis.videoId,
          analysis: analysis
        });
        
        // Add delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 2000));
        
      } catch (error) {
        console.error(`Failed to analyze ${url}:`, error);
        results.push({
          url,
          success: false,
          error: error.message
        });
      }
    }

    res.json({
      success: true,
      totalUrls: urls.length,
      results: results
    });

  } catch (error) {
    console.error('Batch URL analysis error:', error);
    res.status(500).json({ 
      error: 'Failed to analyze URLs',
      details: error.message 
    });
  }
});

// Get analyzed videos
router.get('/videos', async (req, res) => {
  try {
    const { platform, limit = 50, offset = 0 } = req.query;
    
    let sql = 'SELECT * FROM trending_videos';
    let params = [];
    
    if (platform) {
      sql += ' WHERE platform = ?';
      params.push(platform);
    }
    
    sql += ' ORDER BY added_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const videos = await dbHelpers.query(sql, params);
    
    // Parse JSON fields
    const processedVideos = videos.map(video => ({
      ...video,
      analysis_data: video.analysis_data ? JSON.parse(video.analysis_data) : null,
      style_elements: video.style_elements ? JSON.parse(video.style_elements) : [],
      engagement_data: video.engagement_data ? JSON.parse(video.engagement_data) : null
    }));

    res.json(processedVideos);
  } catch (error) {
    console.error('Error fetching videos:', error);
    res.status(500).json({ error: 'Failed to fetch videos' });
  }
});

// Get specific analyzed video
router.get('/videos/:id', async (req, res) => {
  try {
    const video = await dbHelpers.get(
      'SELECT * FROM trending_videos WHERE id = ?',
      [req.params.id]
    );

    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    // Parse JSON fields
    const processedVideo = {
      ...video,
      analysis_data: video.analysis_data ? JSON.parse(video.analysis_data) : null,
      style_elements: video.style_elements ? JSON.parse(video.style_elements) : [],
      engagement_data: video.engagement_data ? JSON.parse(video.engagement_data) : null
    };

    res.json(processedVideo);
  } catch (error) {
    console.error('Error fetching video:', error);
    res.status(500).json({ error: 'Failed to fetch video' });
  }
});

// Re-analyze existing video
router.post('/videos/:id/reanalyze', async (req, res) => {
  try {
    const video = await dbHelpers.get(
      'SELECT * FROM trending_videos WHERE id = ?',
      [req.params.id]
    );

    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    // Re-analyze the video
    const analysis = await analyzeVideoUrl(video.url, req.body.notes);
    
    res.json({
      success: true,
      videoId: video.id,
      analysis: analysis,
      message: 'Video re-analyzed successfully'
    });

  } catch (error) {
    console.error('Re-analysis error:', error);
    res.status(500).json({ 
      error: 'Failed to re-analyze video',
      details: error.message 
    });
  }
});

// Delete analyzed video
router.delete('/videos/:id', async (req, res) => {
  try {
    const result = await dbHelpers.run(
      'DELETE FROM trending_videos WHERE id = ?',
      [req.params.id]
    );

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Video not found' });
    }

    res.json({ success: true, message: 'Video deleted successfully' });
  } catch (error) {
    console.error('Error deleting video:', error);
    res.status(500).json({ error: 'Failed to delete video' });
  }
});

// Get analysis statistics
router.get('/stats', async (req, res) => {
  try {
    const stats = await Promise.all([
      dbHelpers.get('SELECT COUNT(*) as count FROM uploaded_ads'),
      dbHelpers.get('SELECT COUNT(*) as count FROM trending_videos'),
      dbHelpers.get('SELECT COUNT(*) as count FROM style_patterns'),
      dbHelpers.get('SELECT COUNT(*) as count FROM creative_briefs'),
      dbHelpers.query(`
        SELECT platform, COUNT(*) as count 
        FROM trending_videos 
        GROUP BY platform
      `),
      dbHelpers.query(`
        SELECT industry, COUNT(*) as count 
        FROM uploaded_ads 
        WHERE industry IS NOT NULL 
        GROUP BY industry 
        LIMIT 10
      `)
    ]);

    res.json({
      uploadedAds: stats[0].count,
      analyzedVideos: stats[1].count,
      learnedPatterns: stats[2].count,
      creativeBriefs: stats[3].count,
      platformBreakdown: stats[4],
      industryBreakdown: stats[5]
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

export default router;