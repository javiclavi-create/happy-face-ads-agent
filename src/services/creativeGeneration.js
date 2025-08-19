import OpenAI from 'openai';
import { dbHelpers } from '../models/database.js';
import dotenv from 'dotenv';

dotenv.config();
import { getStyleProfile } from './styleLearning.js';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Generate comprehensive creative brief
export async function generateCreativeBrief(params) {
  try {
    const {
      title,
      industry,
      targetAudience,
      keyMessage,
      tone,
      briefDescription,
      includeTrends = true
    } = params;

    console.log(`Generating creative brief for: ${title} (${industry})`);

    // Get learned style patterns and knowledge
    const styleProfile = await getStyleProfile(industry);
    
    // Get relevant trends if requested
    let trendData = '';
    if (includeTrends) {
      const trends = await getRelevantTrends(industry);
      trendData = formatTrendsForPrompt(trends);
    }

    // Generate the creative brief using AI
    const briefPrompt = buildCreativeBriefPrompt({
      title,
      industry,
      targetAudience,
      keyMessage,
      tone,
      briefDescription,
      styleProfile,
      trendData
    });

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: "You are an expert creative director specializing in faceless video ads. Create comprehensive, actionable creative briefs that incorporate learned style patterns and current trends."
        },
        {
          role: "user",
          content: briefPrompt
        }
      ],
      max_tokens: 3000,
      temperature: 0.7
    });

    const briefContent = response.choices[0].message.content;
    const parsedBrief = parseCreativeBrief(briefContent);

    return {
      title,
      industry,
      targetAudience,
      briefContent,
      parsedSections: parsedBrief,
      styleReferences: extractStyleReferences(styleProfile),
      trendsIncorporated: includeTrends ? extractTrendReferences(trendData) : [],
      generatedAt: new Date().toISOString()
    };

  } catch (error) {
    console.error('Error generating creative brief:', error);
    throw new Error(`Creative brief generation failed: ${error.message}`);
  }
}

// Generate video script based on creative brief
export async function generateScript(params) {
  try {
    const { brief, scriptType = 'standard', duration = '60', additionalNotes = '' } = params;

    console.log(`Generating ${scriptType} script for brief: ${brief.title}`);

    // Get style profile for script generation
    const styleProfile = await getStyleProfile(brief.industry);

    const scriptPrompt = buildScriptPrompt({
      brief,
      scriptType,
      duration,
      additionalNotes,
      styleProfile
    });

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: "You are a expert scriptwriter specializing in faceless video ads. Create engaging, conversion-focused scripts that match the learned style and humor patterns."
        },
        {
          role: "user",
          content: scriptPrompt
        }
      ],
      max_tokens: 2500,
      temperature: 0.8
    });

    const scriptContent = response.choices[0].message.content;
    const parsedScript = parseScript(scriptContent);

    return {
      scriptType,
      duration,
      scriptContent,
      parsedSections: parsedScript,
      estimatedDuration: estimateScriptDuration(scriptContent),
      styleElements: extractScriptStyleElements(scriptContent, styleProfile),
      generatedAt: new Date().toISOString()
    };

  } catch (error) {
    console.error('Error generating script:', error);
    throw new Error(`Script generation failed: ${error.message}`);
  }
}

// Generate detailed editing notes
export async function generateEditingNotes(params) {
  try {
    const { brief, focusAreas = [], specificRequests = '' } = params;

    console.log(`Generating editing notes for brief: ${brief.title}`);

    // Get visual style patterns
    const visualPatterns = await getVisualPatterns(brief.industry);

    const editingPrompt = buildEditingNotesPrompt({
      brief,
      focusAreas,
      specificRequests,
      visualPatterns
    });

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: "You are a professional video editor and motion graphics designer. Provide detailed, actionable editing notes that incorporate learned visual styles and best practices."
        },
        {
          role: "user",
          content: editingPrompt
        }
      ],
      max_tokens: 2000,
      temperature: 0.6
    });

    const notesContent = response.choices[0].message.content;
    const parsedNotes = parseEditingNotes(notesContent);

    return {
      content: notesContent,
      parsedSections: parsedNotes,
      focusAreas,
      visualStyleReferences: extractVisualStyleReferences(visualPatterns),
      generatedAt: new Date().toISOString()
    };

  } catch (error) {
    console.error('Error generating editing notes:', error);
    throw new Error(`Editing notes generation failed: ${error.message}`);
  }
}

// Generate multiple creative options with variations
export async function generateMultipleOptions(params) {
  try {
    const { brief, optionCount = 3, variationType = 'tone' } = params;

    console.log(`Generating ${optionCount} creative options with ${variationType} variations`);

    const options = [];

    for (let i = 0; i < optionCount; i++) {
      const variation = await generateVariation(brief, variationType, i + 1);
      options.push(variation);
      
      // Small delay to avoid rate limiting
      if (i < optionCount - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    return {
      variationType,
      optionCount: options.length,
      options,
      generatedAt: new Date().toISOString()
    };

  } catch (error) {
    console.error('Error generating multiple options:', error);
    throw new Error(`Multiple options generation failed: ${error.message}`);
  }
}

// Helper: Build creative brief prompt
function buildCreativeBriefPrompt(params) {
  const {
    title,
    industry,
    targetAudience,
    keyMessage,
    tone,
    briefDescription,
    styleProfile,
    trendData
  } = params;

  return `
Create a comprehensive creative brief for a faceless video ad with these parameters:

CAMPAIGN DETAILS:
- Title: ${title}
- Industry: ${industry}
- Target Audience: ${targetAudience}
- Key Message: ${keyMessage || 'To be defined'}
- Desired Tone: ${tone || 'Engaging and authentic'}
- Brief Description: ${briefDescription || 'Not provided'}

LEARNED STYLE PATTERNS:
- Total Patterns Learned: ${styleProfile.totalPatterns}
- Overall Confidence: ${Math.round(styleProfile.overallConfidence * 100)}%
- Visual Style Elements: ${formatStyleElements(styleProfile.visualstyle)}
- Writing Voice: ${formatStyleElements(styleProfile.writingvoice)}
- Humor Style: ${formatStyleElements(styleProfile.humorstyle)}

${trendData ? `CURRENT TRENDS:\n${trendData}` : ''}

Please create a detailed creative brief that includes:

1. EXECUTIVE SUMMARY
   - Campaign objective and key goals
   - Primary message and value proposition

2. CREATIVE CONCEPT
   - Core creative idea
   - Visual concept direction
   - Content approach and format

3. STYLE DIRECTION
   - Visual style (colors, typography, layout)
   - Tone and voice guidelines
   - Humor/personality approach (based on learned patterns)

4. CONTENT STRUCTURE
   - Hook strategy (first 3 seconds)
   - Content flow and pacing
   - Call-to-action approach

5. TECHNICAL SPECIFICATIONS
   - Video format and dimensions
   - Duration recommendations
   - Platform optimization notes

6. SUCCESS METRICS
   - Key performance indicators
   - Engagement targets

Make the brief actionable and specific, incorporating the learned style patterns while ensuring it's fresh and engaging for the target audience.
  `;
}

// Helper: Build script generation prompt
function buildScriptPrompt(params) {
  const { brief, scriptType, duration, additionalNotes, styleProfile } = params;

  return `
Generate a ${scriptType} video script for this creative brief:

BRIEF CONTEXT:
- Title: ${brief.title}
- Industry: ${brief.industry}
- Target Audience: ${brief.target_audience}
- Key Message: ${brief.key_message}
- Tone: ${brief.tone}

SCRIPT REQUIREMENTS:
- Type: ${scriptType}
- Duration: ${duration} seconds
- Format: Faceless video ad
${additionalNotes ? `- Additional Notes: ${additionalNotes}` : ''}

LEARNED STYLE PATTERNS:
- Writing Voice: ${formatStyleElements(styleProfile.writingvoice)}
- Humor Style: ${formatStyleElements(styleProfile.humorstyle)}
- Content Structure: ${formatStyleElements(styleProfile.contentstructure)}

Create a script that includes:

1. HOOK (0-3 seconds)
   - Attention-grabbing opening
   - Pattern interrupt or curiosity gap

2. PROBLEM/PAIN POINT (3-15 seconds)
   - Relatable problem identification
   - Emotional connection

3. SOLUTION INTRODUCTION (15-35 seconds)
   - Product/service presentation
   - Key benefits highlighted

4. SOCIAL PROOF/CREDIBILITY (35-50 seconds)
   - Testimonials, stats, or results
   - Trust-building elements

5. CALL-TO-ACTION (50-${duration} seconds)
   - Clear, compelling CTA
   - Urgency or incentive

FORMAT:
Present the script with:
- Scene descriptions in [brackets]
- Voiceover text clearly marked
- Timing notes
- Visual direction hints
- Music/sound effect suggestions

Match the learned humor style and writing voice while keeping it conversion-focused and engaging.
  `;
}

// Helper: Build editing notes prompt
function buildEditingNotesPrompt(params) {
  const { brief, focusAreas, specificRequests, visualPatterns } = params;

  return `
Create detailed editing notes for this video ad project:

PROJECT DETAILS:
- Title: ${brief.title}
- Industry: ${brief.industry}
- Target Audience: ${brief.target_audience}
- Tone: ${brief.tone}

${focusAreas.length > 0 ? `FOCUS AREAS: ${focusAreas.join(', ')}` : ''}
${specificRequests ? `SPECIFIC REQUESTS: ${specificRequests}` : ''}

LEARNED VISUAL PATTERNS:
${visualPatterns.map(p => `- ${p.pattern_name}: ${p.pattern_data.content?.substring(0, 200)}...`).join('\n')}

Provide comprehensive editing notes covering:

1. VISUAL STYLE
   - Color palette and grading
   - Typography choices and animation
   - Layout and composition guidelines

2. MOTION GRAPHICS
   - Text animations and transitions
   - Graphic elements and icons
   - Visual hierarchy and timing

3. PACING AND RHYTHM
   - Cut timing and flow
   - Music synchronization
   - Attention maintenance techniques

4. TECHNICAL SPECIFICATIONS
   - Resolution and format settings
   - Platform-specific optimizations
   - Export and compression guidelines

5. BRAND CONSISTENCY
   - Style guide adherence
   - Pattern implementation
   - Quality standards

6. ENGAGEMENT OPTIMIZATION
   - Hook strengthening
   - CTA emphasis
   - Retention techniques

Make the notes specific and actionable for a video editor, incorporating the learned visual patterns while ensuring professional quality output.
  `;
}

// Helper: Generate script variation
async function generateVariation(brief, variationType, varNumber) {
  const variationPrompts = {
    tone: [
      'casual and conversational',
      'authoritative and professional',
      'playful and energetic',
      'empathetic and understanding',
      'bold and confident'
    ],
    structure: [
      'problem-agitation-solution format',
      'story-driven narrative',
      'list-based educational approach',
      'before-and-after transformation',
      'question-based engagement'
    ],
    humor: [
      'subtle wit and clever wordplay',
      'relatable situational humor',
      'pop culture references',
      'self-deprecating humor',
      'observational comedy'
    ]
  };

  const variation = variationPrompts[variationType][varNumber - 1] || variationPrompts[variationType][0];

  const prompt = `
Create a creative concept variation for this brief using ${variation} approach:

ORIGINAL BRIEF:
- Title: ${brief.title}
- Industry: ${brief.industry}  
- Target Audience: ${brief.target_audience}
- Key Message: ${brief.key_message}

VARIATION FOCUS: ${variation}

Provide:
1. Updated creative concept
2. Key messaging adjustments  
3. Visual direction changes
4. Script hook examples
5. Unique selling points for this variation

Keep the core objective the same but adjust the ${variationType} to create a distinct option.
  `;

  const response = await openai.chat.completions.create({
    model: "gpt-4",
    messages: [
      {
        role: "system",
        content: `You are creating variation #${varNumber} with a focus on ${variation}. Make it distinctly different while maintaining effectiveness.`
      },
      {
        role: "user",
        content: prompt
      }
    ],
    max_tokens: 1500,
    temperature: 0.8
  });

  return {
    variationNumber: varNumber,
    variationType,
    focus: variation,
    content: response.choices[0].message.content,
    generatedAt: new Date().toISOString()
  };
}

// Helper functions for parsing and formatting
function parseCreativeBrief(content) {
  return {
    executiveSummary: extractSection(content, 'EXECUTIVE SUMMARY'),
    creativeConcept: extractSection(content, 'CREATIVE CONCEPT'),
    styleDirection: extractSection(content, 'STYLE DIRECTION'),
    contentStructure: extractSection(content, 'CONTENT STRUCTURE'),
    technicalSpecs: extractSection(content, 'TECHNICAL SPECIFICATIONS'),
    successMetrics: extractSection(content, 'SUCCESS METRICS')
  };
}

function parseScript(content) {
  return {
    hook: extractSection(content, 'HOOK'),
    problem: extractSection(content, 'PROBLEM'),
    solution: extractSection(content, 'SOLUTION'),
    socialProof: extractSection(content, 'SOCIAL PROOF'),
    callToAction: extractSection(content, 'CALL-TO-ACTION')
  };
}

function parseEditingNotes(content) {
  return {
    visualStyle: extractSection(content, 'VISUAL STYLE'),
    motionGraphics: extractSection(content, 'MOTION GRAPHICS'),
    pacing: extractSection(content, 'PACING'),
    technical: extractSection(content, 'TECHNICAL'),
    branding: extractSection(content, 'BRAND'),
    engagement: extractSection(content, 'ENGAGEMENT')
  };
}

function extractSection(text, sectionName) {
  const regex = new RegExp(`${sectionName}[:\\s]*([\\s\\S]*?)(?=\\n\\d+\\.|\\n[A-Z ]+:|$)`, 'i');
  const match = text.match(regex);
  return match ? match[1].trim() : '';
}

function formatStyleElements(elements) {
  if (!elements || !Array.isArray(elements) || elements.length === 0) {
    return 'No specific patterns learned yet';
  }
  
  return elements.slice(0, 3).map(el => el.key_phrase || el.content || '').join(', ');
}

function extractStyleReferences(styleProfile) {
  const references = [];
  
  ['visualstyle', 'writingvoice', 'humorstyle'].forEach(category => {
    if (styleProfile[category] && Array.isArray(styleProfile[category])) {
      styleProfile[category].slice(0, 2).forEach(item => {
        if (item.key_phrase) {
          references.push({
            category,
            reference: item.key_phrase,
            confidence: item.effectiveness_score
          });
        }
      });
    }
  });
  
  return references;
}

function estimateScriptDuration(scriptContent) {
  // Rough estimation: 150-180 words per minute for voiceover
  const words = scriptContent.split(/\s+/).length;
  const estimatedMinutes = words / 165; // 165 words per minute average
  return Math.round(estimatedMinutes * 60); // Return seconds
}

function extractScriptStyleElements(scriptContent, styleProfile) {
  const elements = [];
  
  // Extract humor indicators
  const humorIndicators = scriptContent.match(/\b(funny|hilarious|joke|wit|clever|amusing)\b/gi);
  if (humorIndicators) {
    elements.push({ type: 'humor', indicators: humorIndicators });
  }
  
  // Extract tone indicators
  const toneWords = scriptContent.match(/\b(casual|professional|friendly|authoritative|playful)\b/gi);
  if (toneWords) {
    elements.push({ type: 'tone', indicators: toneWords });
  }
  
  return elements;
}

async function getRelevantTrends(industry) {
  const trends = await dbHelpers.query(`
    SELECT * FROM trends_tracker
    WHERE (industry = ? OR industry IS NULL) AND status = 'active'
    ORDER BY updated_at DESC
    LIMIT 10
  `, [industry]);
  
  return trends.map(trend => ({
    ...trend,
    examples: trend.examples ? JSON.parse(trend.examples) : []
  }));
}

function formatTrendsForPrompt(trends) {
  if (trends.length === 0) return '';
  
  return trends.map(trend => 
    `- ${trend.trend_name}: ${trend.trend_description} (${trend.effectiveness})`
  ).join('\n');
}

function extractTrendReferences(trendData) {
  if (!trendData) return [];
  
  const trendLines = trendData.split('\n');
  return trendLines.map(line => {
    const match = line.match(/- (.+?):/);
    return match ? match[1] : null;
  }).filter(Boolean);
}

async function getVisualPatterns(industry) {
  const patterns = await dbHelpers.query(`
    SELECT * FROM style_patterns
    WHERE pattern_type = 'visual' 
    AND (industry = ? OR industry IS NULL)
    AND confidence_score > 0.4
    ORDER BY confidence_score DESC
    LIMIT 10
  `, [industry]);
  
  return patterns.map(pattern => ({
    ...pattern,
    pattern_data: pattern.pattern_data ? JSON.parse(pattern.pattern_data) : {}
  }));
}

function extractVisualStyleReferences(visualPatterns) {
  return visualPatterns.map(pattern => ({
    name: pattern.pattern_name,
    confidence: pattern.confidence_score,
    description: pattern.pattern_data.content?.substring(0, 100) + '...'
  }));
}