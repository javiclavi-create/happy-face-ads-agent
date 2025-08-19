import OpenAI from 'openai';
import { dbHelpers } from '../models/database.js';
import dotenv from 'dotenv';

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Learn and consolidate patterns from existing data
export async function learnFromPatterns(industry = null, forceRelearn = false) {
  try {
    console.log(`Starting style learning process${industry ? ` for ${industry}` : ''}`);

    // Get existing patterns
    const patterns = await getExistingPatterns(industry);
    
    if (patterns.length === 0) {
      return {
        learnedPatterns: 0,
        updatedKnowledge: 0,
        message: 'No patterns found to learn from'
      };
    }

    // Group patterns by type for analysis
    const groupedPatterns = groupPatternsByType(patterns);
    
    // Analyze each pattern type
    const learningResults = await Promise.all([
      analyzePatternsGroup(groupedPatterns.visual || [], 'visual_style', industry),
      analyzePatternsGroup(groupedPatterns.writing || [], 'writing_voice', industry),
      analyzePatternsGroup(groupedPatterns.humor || [], 'humor_style', industry),
      analyzePatternsGroup(groupedPatterns.structure || [], 'content_structure', industry)
    ]);

    // Consolidate and update knowledge base
    let totalUpdatedKnowledge = 0;
    for (const result of learningResults) {
      if (result && result.knowledgeEntries > 0) {
        totalUpdatedKnowledge += result.knowledgeEntries;
      }
    }

    // Update pattern confidence scores based on learning
    await updatePatternConfidence(patterns, industry);

    return {
      learnedPatterns: patterns.length,
      updatedKnowledge: totalUpdatedKnowledge,
      patternBreakdown: {
        visual: groupedPatterns.visual?.length || 0,
        writing: groupedPatterns.writing?.length || 0,
        humor: groupedPatterns.humor?.length || 0,
        structure: groupedPatterns.structure?.length || 0
      }
    };

  } catch (error) {
    console.error('Error in style learning process:', error);
    throw new Error(`Style learning failed: ${error.message}`);
  }
}

// Get current style profile
export async function getStyleProfile(industry = null) {
  try {
    const profile = {
      industry,
      lastUpdated: new Date().toISOString(),
      visualStyle: {},
      writingVoice: {},
      humorStyle: {},
      contentStructure: {},
      overallConfidence: 0,
      totalPatterns: 0
    };

    // Get knowledge base entries for each category
    const categories = ['visual_style', 'writing_voice', 'humor_style', 'content_structure'];
    
    for (const category of categories) {
      const entries = await dbHelpers.query(`
        SELECT key_phrase, value_data, effectiveness_score, usage_count
        FROM knowledge_base
        WHERE category = ?
        ORDER BY effectiveness_score DESC, usage_count DESC
        LIMIT 10
      `, [category]);

      const processedEntries = entries.map(entry => ({
        ...entry,
        value_data: entry.value_data ? JSON.parse(entry.value_data) : {}
      }));

      profile[category.replace('_', '')] = processedEntries;
    }

    // Get pattern statistics
    const stats = await dbHelpers.get(`
      SELECT COUNT(*) as total, AVG(confidence_score) as avg_confidence
      FROM style_patterns
      ${industry ? 'WHERE (industry = ? OR industry IS NULL)' : ''}
    `, industry ? [industry] : []);

    profile.totalPatterns = stats.total;
    profile.overallConfidence = stats.avg_confidence || 0;

    return profile;

  } catch (error) {
    console.error('Error getting style profile:', error);
    throw new Error(`Failed to get style profile: ${error.message}`);
  }
}

// Update style preferences
export async function updateStylePreferences(preferences, industry = null) {
  try {
    console.log('Updating style preferences:', preferences);

    const updatedPatterns = [];

    // Process each preference category
    for (const [category, prefs] of Object.entries(preferences)) {
      if (prefs && typeof prefs === 'object') {
        // Update or create knowledge base entries
        for (const [key, value] of Object.entries(prefs)) {
          const existing = await dbHelpers.get(`
            SELECT * FROM knowledge_base
            WHERE category = ? AND key_phrase = ?
          `, [category, key]);

          if (existing) {
            // Update existing entry
            await dbHelpers.run(`
              UPDATE knowledge_base
              SET value_data = ?, effectiveness_score = ?, last_used = CURRENT_TIMESTAMP
              WHERE id = ?
            `, [
              JSON.stringify(value),
              value.effectiveness || existing.effectiveness_score,
              existing.id
            ]);
          } else {
            // Create new entry
            await dbHelpers.run(`
              INSERT INTO knowledge_base (category, key_phrase, value_data, effectiveness_score)
              VALUES (?, ?, ?, ?)
            `, [
              category,
              key,
              JSON.stringify(value),
              value.effectiveness || 0.7
            ]);
          }

          updatedPatterns.push({ category, key, action: existing ? 'updated' : 'created' });
        }
      }
    }

    return {
      success: true,
      updatedPatterns
    };

  } catch (error) {
    console.error('Error updating style preferences:', error);
    throw new Error(`Failed to update preferences: ${error.message}`);
  }
}

// Generate style suggestions for new content
export async function generateStyleSuggestions(params) {
  try {
    const { contentType, industry, targetAudience, briefDescription } = params;

    // Get relevant patterns and knowledge
    const [patterns, knowledge] = await Promise.all([
      getRelevantPatterns(industry, contentType),
      getRelevantKnowledge(industry, contentType)
    ]);

    // Generate AI-powered suggestions
    const suggestions = await generateAISuggestions({
      contentType,
      industry,
      targetAudience,
      briefDescription,
      patterns,
      knowledge
    });

    return {
      contentType,
      industry,
      suggestions,
      basedOnPatterns: patterns.length,
      basedOnKnowledge: knowledge.length,
      generatedAt: new Date().toISOString()
    };

  } catch (error) {
    console.error('Error generating style suggestions:', error);
    throw new Error(`Failed to generate suggestions: ${error.message}`);
  }
}

// Helper: Get existing patterns for learning
async function getExistingPatterns(industry) {
  let sql = 'SELECT * FROM style_patterns WHERE confidence_score > 0.2';
  let params = [];
  
  if (industry) {
    sql += ' AND (industry = ? OR industry IS NULL)';
    params.push(industry);
  }
  
  sql += ' ORDER BY confidence_score DESC, created_at DESC';
  
  const patterns = await dbHelpers.query(sql, params);
  
  return patterns.map(pattern => ({
    ...pattern,
    pattern_data: pattern.pattern_data ? JSON.parse(pattern.pattern_data) : {}
  }));
}

// Helper: Group patterns by type
function groupPatternsByType(patterns) {
  return patterns.reduce((groups, pattern) => {
    const type = pattern.pattern_type;
    if (!groups[type]) groups[type] = [];
    groups[type].push(pattern);
    return groups;
  }, {});
}

// Helper: Analyze patterns group with AI
async function analyzePatternsGroup(patterns, category, industry) {
  if (patterns.length === 0) return null;

  try {
    const patternContents = patterns.map(p => p.pattern_data.content || '').join('\n---\n');
    
    const analysisPrompt = `
Analyze these ${category} patterns from ${patterns.length} examples and extract key insights:

${patternContents}

Please identify:
1. Common themes and recurring elements
2. Effective techniques that appear frequently
3. Style characteristics that define this approach
4. Key phrases or concepts that should be preserved
5. Success patterns that should be emphasized

Provide actionable insights that can be applied to future content creation.
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: `You are analyzing ${category} patterns to extract key insights for content creation. Focus on identifying reusable, actionable elements.`
        },
        {
          role: "user",
          content: analysisPrompt
        }
      ],
      max_tokens: 1500,
      temperature: 0.2
    });

    const insights = response.choices[0].message.content;
    
    // Store insights in knowledge base
    const knowledgeEntries = await storeInsightsAsKnowledge(insights, category, industry);

    return {
      category,
      patternsAnalyzed: patterns.length,
      insights,
      knowledgeEntries
    };

  } catch (error) {
    console.error(`Error analyzing ${category} patterns:`, error);
    return null;
  }
}

// Helper: Store AI insights as knowledge base entries
async function storeInsightsAsKnowledge(insights, category, industry) {
  try {
    // Extract key phrases and concepts from insights
    const keyPhrases = extractKeyPhrases(insights);
    let stored = 0;

    for (const phrase of keyPhrases) {
      // Check if similar knowledge already exists
      const existing = await dbHelpers.get(`
        SELECT * FROM knowledge_base
        WHERE category = ? AND key_phrase LIKE ?
      `, [category, `%${phrase.key}%`]);

      if (!existing && phrase.key.length > 3) {
        await dbHelpers.run(`
          INSERT INTO knowledge_base (category, key_phrase, value_data, effectiveness_score)
          VALUES (?, ?, ?, ?)
        `, [
          category,
          phrase.key,
          JSON.stringify({
            insight: phrase.context,
            source: 'ai_analysis',
            extracted_at: new Date().toISOString()
          }),
          phrase.importance
        ]);
        stored++;
      }
    }

    return stored;
  } catch (error) {
    console.error('Error storing insights:', error);
    return 0;
  }
}

// Helper: Extract key phrases from AI insights
function extractKeyPhrases(text) {
  const phrases = [];
  const sentences = text.split(/[.!?]+/);
  
  sentences.forEach(sentence => {
    sentence = sentence.trim();
    if (sentence.length > 20) {
      // Look for important phrases
      const importantTerms = sentence.match(/\b(effective|successful|key|important|crucial|significant|common|recurring)\b/gi);
      if (importantTerms) {
        // Extract the main concept from the sentence
        const concepts = sentence.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b/g);
        if (concepts) {
          concepts.forEach(concept => {
            if (concept.length > 3) {
              phrases.push({
                key: concept.toLowerCase(),
                context: sentence,
                importance: 0.6 + (importantTerms.length * 0.1)
              });
            }
          });
        }
      }
    }
  });
  
  return phrases.slice(0, 10); // Limit to top 10 phrases
}

// Helper: Update pattern confidence based on learning
async function updatePatternConfidence(patterns, industry) {
  try {
    for (const pattern of patterns) {
      // Increase confidence for patterns that contributed to learning
      const newConfidence = Math.min(pattern.confidence_score + 0.1, 1.0);
      
      await dbHelpers.run(`
        UPDATE style_patterns
        SET confidence_score = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [newConfidence, pattern.id]);
    }
  } catch (error) {
    console.error('Error updating pattern confidence:', error);
  }
}

// Helper: Get relevant patterns for suggestions
async function getRelevantPatterns(industry, contentType) {
  let sql = `
    SELECT * FROM style_patterns
    WHERE confidence_score > 0.4
  `;
  let params = [];
  
  if (industry) {
    sql += ' AND (industry = ? OR industry IS NULL)';
    params.push(industry);
  }
  
  sql += ' ORDER BY confidence_score DESC LIMIT 20';
  
  const patterns = await dbHelpers.query(sql, params);
  return patterns.map(p => ({
    ...p,
    pattern_data: p.pattern_data ? JSON.parse(p.pattern_data) : {}
  }));
}

// Helper: Get relevant knowledge for suggestions
async function getRelevantKnowledge(industry, contentType) {
  const knowledge = await dbHelpers.query(`
    SELECT * FROM knowledge_base
    WHERE effectiveness_score > 0.5
    ORDER BY effectiveness_score DESC, usage_count DESC
    LIMIT 15
  `);
  
  return knowledge.map(k => ({
    ...k,
    value_data: k.value_data ? JSON.parse(k.value_data) : {}
  }));
}

// Helper: Generate AI suggestions based on learned patterns
async function generateAISuggestions(params) {
  try {
    const { contentType, industry, targetAudience, briefDescription, patterns, knowledge } = params;
    
    const contextPrompt = `
Generate creative style suggestions for a ${contentType} in the ${industry} industry targeting ${targetAudience}.

Brief Description: ${briefDescription}

Based on learned patterns and knowledge:

VISUAL PATTERNS:
${patterns.filter(p => p.pattern_type === 'visual').map(p => p.pattern_data.content).join('\n')}

WRITING PATTERNS:
${patterns.filter(p => p.pattern_type === 'writing').map(p => p.pattern_data.content).join('\n')}

KNOWLEDGE BASE:
${knowledge.map(k => `${k.key_phrase}: ${k.value_data.insight || k.value_data.content || ''}`).join('\n')}

Provide specific, actionable suggestions for:
1. Visual Style (colors, typography, layout)
2. Messaging Approach (tone, voice, key messages)
3. Content Structure (format, pacing, hooks)
4. Creative Elements (unique features, engagement tactics)

Make suggestions that align with the learned patterns while being fresh and engaging.
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: "You are a creative strategist providing specific, actionable style suggestions based on learned patterns and knowledge. Be concrete and practical."
        },
        {
          role: "user",
          content: contextPrompt
        }
      ],
      max_tokens: 2000,
      temperature: 0.7
    });

    return parseSuggestions(response.choices[0].message.content);

  } catch (error) {
    console.error('Error generating AI suggestions:', error);
    return {
      visualStyle: [],
      messagingApproach: [],
      contentStructure: [],
      creativeElements: []
    };
  }
}

// Helper: Parse AI suggestions into structured format
function parseSuggestions(suggestionsText) {
  return {
    visualStyle: extractSection(suggestionsText, 'Visual Style'),
    messagingApproach: extractSection(suggestionsText, 'Messaging Approach'),
    contentStructure: extractSection(suggestionsText, 'Content Structure'),
    creativeElements: extractSection(suggestionsText, 'Creative Elements'),
    fullText: suggestionsText
  };
}

// Helper: Extract section from text
function extractSection(text, sectionName) {
  const regex = new RegExp(`${sectionName}[:\\s]*([\\s\\S]*?)(?=\\d+\\.|$)`, 'i');
  const match = text.match(regex);
  return match ? match[1].trim() : '';
}