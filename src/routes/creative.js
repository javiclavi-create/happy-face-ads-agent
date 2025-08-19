import express from 'express';
import { 
  generateCreativeBrief, 
  generateScript, 
  generateEditingNotes,
  generateMultipleOptions 
} from '../services/creativeGeneration.js';
import { dbHelpers } from '../models/database.js';

const router = express.Router();

// Generate creative brief
router.post('/brief', async (req, res) => {
  try {
    const {
      title,
      industry,
      targetAudience,
      keyMessage,
      tone,
      briefDescription,
      includeTrends = true
    } = req.body;

    if (!title || !industry || !targetAudience) {
      return res.status(400).json({ 
        error: 'Title, industry, and target audience are required' 
      });
    }

    const brief = await generateCreativeBrief({
      title,
      industry,
      targetAudience,
      keyMessage,
      tone,
      briefDescription,
      includeTrends
    });

    // Save brief to database
    const result = await dbHelpers.run(`
      INSERT INTO creative_briefs (
        title, industry, target_audience, key_message, tone, 
        style_references, brief_content, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      title,
      industry,
      targetAudience,
      keyMessage || '',
      tone || '',
      JSON.stringify(brief.styleReferences || []),
      brief.briefContent,
      'draft'
    ]);

    res.json({
      success: true,
      briefId: result.id,
      brief
    });

  } catch (error) {
    console.error('Error generating creative brief:', error);
    res.status(500).json({ 
      error: 'Failed to generate creative brief',
      details: error.message 
    });
  }
});

// Generate script for existing brief
router.post('/brief/:id/script', async (req, res) => {
  try {
    const brief = await dbHelpers.get(
      'SELECT * FROM creative_briefs WHERE id = ?',
      [req.params.id]
    );

    if (!brief) {
      return res.status(404).json({ error: 'Creative brief not found' });
    }

    const { scriptType = 'standard', duration = '60', additionalNotes = '' } = req.body;

    const script = await generateScript({
      brief: {
        ...brief,
        style_references: brief.style_references ? JSON.parse(brief.style_references) : []
      },
      scriptType,
      duration,
      additionalNotes
    });

    // Update brief with generated script
    await dbHelpers.run(`
      UPDATE creative_briefs 
      SET script_content = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [script.scriptContent, req.params.id]);

    res.json({
      success: true,
      briefId: req.params.id,
      script
    });

  } catch (error) {
    console.error('Error generating script:', error);
    res.status(500).json({ 
      error: 'Failed to generate script',
      details: error.message 
    });
  }
});

// Generate editing notes for existing brief
router.post('/brief/:id/editing-notes', async (req, res) => {
  try {
    const brief = await dbHelpers.get(
      'SELECT * FROM creative_briefs WHERE id = ?',
      [req.params.id]
    );

    if (!brief) {
      return res.status(404).json({ error: 'Creative brief not found' });
    }

    const { focusAreas = [], specificRequests = '' } = req.body;

    const editingNotes = await generateEditingNotes({
      brief: {
        ...brief,
        style_references: brief.style_references ? JSON.parse(brief.style_references) : []
      },
      focusAreas,
      specificRequests
    });

    // Update brief with editing notes
    await dbHelpers.run(`
      UPDATE creative_briefs 
      SET editing_notes = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [editingNotes.content, req.params.id]);

    res.json({
      success: true,
      briefId: req.params.id,
      editingNotes
    });

  } catch (error) {
    console.error('Error generating editing notes:', error);
    res.status(500).json({ 
      error: 'Failed to generate editing notes',
      details: error.message 
    });
  }
});

// Generate multiple creative options
router.post('/brief/:id/options', async (req, res) => {
  try {
    const brief = await dbHelpers.get(
      'SELECT * FROM creative_briefs WHERE id = ?',
      [req.params.id]
    );

    if (!brief) {
      return res.status(404).json({ error: 'Creative brief not found' });
    }

    const { optionCount = 3, variationType = 'tone' } = req.body;

    const options = await generateMultipleOptions({
      brief: {
        ...brief,
        style_references: brief.style_references ? JSON.parse(brief.style_references) : []
      },
      optionCount: Math.min(optionCount, 5), // Limit to 5 options
      variationType
    });

    res.json({
      success: true,
      briefId: req.params.id,
      options
    });

  } catch (error) {
    console.error('Error generating creative options:', error);
    res.status(500).json({ 
      error: 'Failed to generate creative options',
      details: error.message 
    });
  }
});

// Get all creative briefs
router.get('/briefs', async (req, res) => {
  try {
    const { industry, status, limit = 50, offset = 0 } = req.query;
    
    let sql = 'SELECT * FROM creative_briefs';
    let params = [];
    let conditions = [];
    
    if (industry) {
      conditions.push('industry = ?');
      params.push(industry);
    }
    
    if (status) {
      conditions.push('status = ?');
      params.push(status);
    }
    
    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }
    
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const briefs = await dbHelpers.query(sql, params);
    
    // Parse JSON fields
    const processedBriefs = briefs.map(brief => ({
      ...brief,
      style_references: brief.style_references ? JSON.parse(brief.style_references) : []
    }));

    res.json(processedBriefs);
  } catch (error) {
    console.error('Error fetching creative briefs:', error);
    res.status(500).json({ error: 'Failed to fetch creative briefs' });
  }
});

// Get specific creative brief
router.get('/briefs/:id', async (req, res) => {
  try {
    const brief = await dbHelpers.get(
      'SELECT * FROM creative_briefs WHERE id = ?',
      [req.params.id]
    );

    if (!brief) {
      return res.status(404).json({ error: 'Creative brief not found' });
    }

    // Parse JSON fields
    const processedBrief = {
      ...brief,
      style_references: brief.style_references ? JSON.parse(brief.style_references) : []
    };

    res.json(processedBrief);
  } catch (error) {
    console.error('Error fetching creative brief:', error);
    res.status(500).json({ error: 'Failed to fetch creative brief' });
  }
});

// Update creative brief
router.put('/briefs/:id', async (req, res) => {
  try {
    const {
      title,
      industry,
      target_audience,
      key_message,
      tone,
      brief_content,
      status
    } = req.body;

    const updateFields = [];
    const params = [];

    if (title !== undefined) {
      updateFields.push('title = ?');
      params.push(title);
    }
    if (industry !== undefined) {
      updateFields.push('industry = ?');
      params.push(industry);
    }
    if (target_audience !== undefined) {
      updateFields.push('target_audience = ?');
      params.push(target_audience);
    }
    if (key_message !== undefined) {
      updateFields.push('key_message = ?');
      params.push(key_message);
    }
    if (tone !== undefined) {
      updateFields.push('tone = ?');
      params.push(tone);
    }
    if (brief_content !== undefined) {
      updateFields.push('brief_content = ?');
      params.push(brief_content);
    }
    if (status !== undefined) {
      updateFields.push('status = ?');
      params.push(status);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    params.push(req.params.id);

    const sql = `UPDATE creative_briefs SET ${updateFields.join(', ')} WHERE id = ?`;
    const result = await dbHelpers.run(sql, params);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Creative brief not found' });
    }

    res.json({
      success: true,
      message: 'Creative brief updated successfully'
    });

  } catch (error) {
    console.error('Error updating creative brief:', error);
    res.status(500).json({ error: 'Failed to update creative brief' });
  }
});

// Delete creative brief
router.delete('/briefs/:id', async (req, res) => {
  try {
    const result = await dbHelpers.run(
      'DELETE FROM creative_briefs WHERE id = ?',
      [req.params.id]
    );

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Creative brief not found' });
    }

    res.json({
      success: true,
      message: 'Creative brief deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting creative brief:', error);
    res.status(500).json({ error: 'Failed to delete creative brief' });
  }
});

// Get creative analytics
router.get('/analytics', async (req, res) => {
  try {
    const { industry, days = 30 } = req.query;
    
    const analytics = await Promise.all([
      // Brief status distribution
      dbHelpers.query(`
        SELECT status, COUNT(*) as count
        FROM creative_briefs
        ${industry ? 'WHERE industry = ?' : ''}
        GROUP BY status
      `, industry ? [industry] : []),
      
      // Industry breakdown
      dbHelpers.query(`
        SELECT industry, COUNT(*) as count
        FROM creative_briefs
        GROUP BY industry
        ORDER BY count DESC
      `),
      
      // Recent activity
      dbHelpers.query(`
        SELECT DATE(created_at) as date, COUNT(*) as briefs_created
        FROM creative_briefs
        WHERE created_at >= datetime('now', '-${parseInt(days)} days')
        GROUP BY DATE(created_at)
        ORDER BY date DESC
      `),
      
      // Total counts
      dbHelpers.get(`
        SELECT 
          COUNT(*) as total_briefs,
          COUNT(CASE WHEN script_content IS NOT NULL THEN 1 END) as briefs_with_scripts,
          COUNT(CASE WHEN editing_notes IS NOT NULL THEN 1 END) as briefs_with_notes
        FROM creative_briefs
        ${industry ? 'WHERE industry = ?' : ''}
      `, industry ? [industry] : [])
    ]);

    res.json({
      statusDistribution: analytics[0],
      industryBreakdown: analytics[1],
      recentActivity: analytics[2],
      totals: analytics[3]
    });
  } catch (error) {
    console.error('Error fetching creative analytics:', error);
    res.status(500).json({ error: 'Failed to fetch creative analytics' });
  }
});

export default router;