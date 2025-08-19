import express from 'express';
import { 
  learnFromPatterns, 
  getStyleProfile, 
  updateStylePreferences,
  generateStyleSuggestions 
} from '../services/styleLearning.js';
import { dbHelpers } from '../models/database.js';

const router = express.Router();

// Get current style profile
router.get('/profile', async (req, res) => {
  try {
    const { industry } = req.query;
    const styleProfile = await getStyleProfile(industry);
    res.json(styleProfile);
  } catch (error) {
    console.error('Error getting style profile:', error);
    res.status(500).json({ error: 'Failed to get style profile' });
  }
});

// Update style preferences
router.post('/preferences', async (req, res) => {
  try {
    const { preferences, industry } = req.body;
    
    if (!preferences) {
      return res.status(400).json({ error: 'Preferences are required' });
    }

    const result = await updateStylePreferences(preferences, industry);
    res.json({
      success: true,
      message: 'Style preferences updated',
      updatedPatterns: result.updatedPatterns
    });
  } catch (error) {
    console.error('Error updating style preferences:', error);
    res.status(500).json({ error: 'Failed to update style preferences' });
  }
});

// Trigger learning from existing patterns
router.post('/learn', async (req, res) => {
  try {
    const { industry, forceRelearn = false } = req.body;
    
    const learningResult = await learnFromPatterns(industry, forceRelearn);
    
    res.json({
      success: true,
      message: 'Style learning completed',
      learnedPatterns: learningResult.learnedPatterns,
      updatedKnowledge: learningResult.updatedKnowledge
    });
  } catch (error) {
    console.error('Error during style learning:', error);
    res.status(500).json({ error: 'Failed to learn from patterns' });
  }
});

// Get style suggestions for new content
router.post('/suggestions', async (req, res) => {
  try {
    const { contentType, industry, targetAudience, briefDescription } = req.body;
    
    if (!contentType) {
      return res.status(400).json({ error: 'Content type is required' });
    }

    const suggestions = await generateStyleSuggestions({
      contentType,
      industry,
      targetAudience,
      briefDescription
    });

    res.json({
      success: true,
      suggestions
    });
  } catch (error) {
    console.error('Error generating style suggestions:', error);
    res.status(500).json({ error: 'Failed to generate style suggestions' });
  }
});

// Get all learned patterns
router.get('/patterns', async (req, res) => {
  try {
    const { 
      patternType, 
      industry, 
      minConfidence = 0.3, 
      limit = 100, 
      offset = 0 
    } = req.query;
    
    let sql = 'SELECT * FROM style_patterns WHERE confidence_score >= ?';
    let params = [parseFloat(minConfidence)];
    
    if (patternType) {
      sql += ' AND pattern_type = ?';
      params.push(patternType);
    }
    
    if (industry) {
      sql += ' AND (industry = ? OR industry IS NULL)';
      params.push(industry);
    }
    
    sql += ' ORDER BY confidence_score DESC, updated_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const patterns = await dbHelpers.query(sql, params);
    
    // Parse pattern data
    const processedPatterns = patterns.map(pattern => ({
      ...pattern,
      pattern_data: pattern.pattern_data ? JSON.parse(pattern.pattern_data) : null
    }));

    res.json(processedPatterns);
  } catch (error) {
    console.error('Error fetching patterns:', error);
    res.status(500).json({ error: 'Failed to fetch patterns' });
  }
});

// Get knowledge base entries
router.get('/knowledge', async (req, res) => {
  try {
    const { category, limit = 100, offset = 0 } = req.query;
    
    let sql = 'SELECT * FROM knowledge_base';
    let params = [];
    
    if (category) {
      sql += ' WHERE category = ?';
      params.push(category);
    }
    
    sql += ' ORDER BY effectiveness_score DESC, usage_count DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const knowledge = await dbHelpers.query(sql, params);
    
    // Parse JSON data
    const processedKnowledge = knowledge.map(entry => ({
      ...entry,
      value_data: entry.value_data ? JSON.parse(entry.value_data) : null
    }));

    res.json(processedKnowledge);
  } catch (error) {
    console.error('Error fetching knowledge base:', error);
    res.status(500).json({ error: 'Failed to fetch knowledge base' });
  }
});

// Update pattern confidence score
router.put('/patterns/:id/confidence', async (req, res) => {
  try {
    const { confidence } = req.body;
    
    if (confidence < 0 || confidence > 1) {
      return res.status(400).json({ error: 'Confidence must be between 0 and 1' });
    }

    const result = await dbHelpers.run(
      'UPDATE style_patterns SET confidence_score = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [confidence, req.params.id]
    );

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Pattern not found' });
    }

    res.json({
      success: true,
      message: 'Pattern confidence updated'
    });
  } catch (error) {
    console.error('Error updating pattern confidence:', error);
    res.status(500).json({ error: 'Failed to update pattern confidence' });
  }
});

// Delete pattern
router.delete('/patterns/:id', async (req, res) => {
  try {
    const result = await dbHelpers.run(
      'DELETE FROM style_patterns WHERE id = ?',
      [req.params.id]
    );

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Pattern not found' });
    }

    res.json({
      success: true,
      message: 'Pattern deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting pattern:', error);
    res.status(500).json({ error: 'Failed to delete pattern' });
  }
});

// Get style analytics
router.get('/analytics', async (req, res) => {
  try {
    const { industry, days = 30 } = req.query;
    
    const analytics = await Promise.all([
      // Pattern type distribution
      dbHelpers.query(`
        SELECT pattern_type, COUNT(*) as count, AVG(confidence_score) as avg_confidence
        FROM style_patterns
        ${industry ? 'WHERE (industry = ? OR industry IS NULL)' : ''}
        GROUP BY pattern_type
      `, industry ? [industry] : []),
      
      // Learning progress over time
      dbHelpers.query(`
        SELECT DATE(created_at) as date, COUNT(*) as patterns_learned
        FROM style_patterns
        WHERE created_at >= datetime('now', '-${parseInt(days)} days')
        ${industry ? 'AND (industry = ? OR industry IS NULL)' : ''}
        GROUP BY DATE(created_at)
        ORDER BY date DESC
      `, industry ? [industry] : []),
      
      // Top knowledge categories
      dbHelpers.query(`
        SELECT category, COUNT(*) as entries, AVG(effectiveness_score) as avg_effectiveness
        FROM knowledge_base
        GROUP BY category
        ORDER BY avg_effectiveness DESC
      `),
      
      // Source analysis
      dbHelpers.query(`
        SELECT source_type, COUNT(*) as count
        FROM style_patterns
        ${industry ? 'WHERE (industry = ? OR industry IS NULL)' : ''}
        GROUP BY source_type
      `, industry ? [industry] : [])
    ]);

    res.json({
      patternDistribution: analytics[0],
      learningProgress: analytics[1],
      knowledgeCategories: analytics[2],
      sourceAnalysis: analytics[3]
    });
  } catch (error) {
    console.error('Error fetching style analytics:', error);
    res.status(500).json({ error: 'Failed to fetch style analytics' });
  }
});

export default router;