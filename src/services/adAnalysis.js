import OpenAI from 'openai';
import sharp from 'sharp';
import dotenv from 'dotenv';

dotenv.config();
import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';
import fs from 'fs';
import path from 'path';
import { dbHelpers } from '../models/database.js';

// Set ffmpeg path
ffmpeg.setFfmpegPath(ffmpegStatic);

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Analyze uploaded ad (image or video)
export async function analyzeUploadedAd(file, industry, performanceNotes) {
  try {
    console.log(`Analyzing ${file.mimetype.startsWith('image/') ? 'image' : 'video'}: ${file.filename}`);
    
    let analysisPrompt = '';
    let imageData = null;

    if (file.mimetype.startsWith('image/')) {
      // Process image
      imageData = await processImageForAnalysis(file.path);
      analysisPrompt = buildImageAnalysisPrompt(industry, performanceNotes);
    } else {
      // Process video - extract key frames
      const frames = await extractVideoFrames(file.path);
      imageData = frames[0]; // Use first frame for now
      analysisPrompt = buildVideoAnalysisPrompt(industry, performanceNotes);
    }

    // Analyze with OpenAI Vision API
    const response = await openai.chat.completions.create({
      model: "gpt-4-vision-preview",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: analysisPrompt
            },
            {
              type: "image_url",
              image_url: {
                url: `data:image/jpeg;base64,${imageData}`
              }
            }
          ]
        }
      ],
      max_tokens: 2000
    });

    const analysisText = response.choices[0].message.content;
    const analysisData = parseAnalysisResponse(analysisText);
    
    // Extract style tags and patterns
    const styleTags = extractStyleTags(analysisData);
    
    // Store learned patterns in database
    await storeLearnedPatterns(analysisData, file.filename, industry);

    return {
      analysisData,
      styleTags,
      rawAnalysis: analysisText
    };

  } catch (error) {
    console.error('Error analyzing ad:', error);
    throw new Error(`Analysis failed: ${error.message}`);
  }
}

// Process image for AI analysis
async function processImageForAnalysis(imagePath) {
  try {
    const processedImage = await sharp(imagePath)
      .resize(1024, 1024, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toBuffer();
    
    return processedImage.toString('base64');
  } catch (error) {
    console.error('Error processing image:', error);
    throw error;
  }
}

// Extract frames from video for analysis
async function extractVideoFrames(videoPath, numFrames = 3) {
  return new Promise((resolve, reject) => {
    const frames = [];
    const tempDir = path.dirname(videoPath);
    
    // Extract frames at different timestamps
    const timestamps = ['00:00:01', '00:00:02', '00:00:03'];
    
    let completedFrames = 0;
    
    timestamps.forEach((timestamp, index) => {
      const framePath = path.join(tempDir, `frame_${index}_${Date.now()}.jpg`);
      
      ffmpeg(videoPath)
        .screenshot({
          timestamps: [timestamp],
          filename: `frame_${index}_${Date.now()}.jpg`,
          folder: tempDir,
          size: '1024x1024'
        })
        .on('end', async () => {
          try {
            const frameBuffer = fs.readFileSync(framePath);
            frames.push(frameBuffer.toString('base64'));
            
            // Clean up temp file
            fs.unlinkSync(framePath);
            
            completedFrames++;
            if (completedFrames === timestamps.length) {
              resolve(frames);
            }
          } catch (error) {
            reject(error);
          }
        })
        .on('error', (error) => {
          console.error('Error extracting frame:', error);
          completedFrames++;
          if (completedFrames === timestamps.length) {
            resolve(frames);
          }
        });
    });
  });
}

// Build analysis prompt for images
function buildImageAnalysisPrompt(industry, performanceNotes) {
  return `
Analyze this advertisement image and provide detailed insights about its creative elements and style patterns.

${industry ? `Industry: ${industry}` : ''}
${performanceNotes ? `Performance Notes: ${performanceNotes}` : ''}

Please analyze and provide structured feedback on:

1. VISUAL STYLE:
   - Color scheme and palette
   - Typography choices
   - Layout and composition
   - Visual hierarchy
   - Graphic elements and icons

2. MESSAGING APPROACH:
   - Tone and voice
   - Key message clarity
   - Call-to-action effectiveness
   - Emotional appeal

3. DESIGN PATTERNS:
   - Creative format/template style
   - Text placement patterns
   - Visual element arrangement
   - Brand presentation style

4. HUMOR/PERSONALITY:
   - Humor style (if any)
   - Personality traits conveyed
   - Relatability factors

5. EFFECTIVENESS FACTORS:
   - Attention-grabbing elements
   - Clear value proposition
   - Visual appeal factors
   - Potential improvement areas

Provide your response in a structured JSON-like format that can be parsed and stored for pattern recognition.
  `;
}

// Build analysis prompt for videos
function buildVideoAnalysisPrompt(industry, performanceNotes) {
  return `
Analyze this video advertisement frame and provide detailed insights about its creative elements and style patterns.

${industry ? `Industry: ${industry}` : ''}
${performanceNotes ? `Performance Notes: ${performanceNotes}` : ''}

Please analyze and provide structured feedback on:

1. VISUAL STYLE:
   - Color scheme and visual aesthetics
   - Text overlay style and typography
   - Scene composition and framing
   - Visual transitions (if apparent)

2. CONTENT FORMAT:
   - Video format type (talking head, animation, product demo, etc.)
   - Hook/opening style
   - Storytelling approach
   - Call-to-action presentation

3. BRAND PRESENTATION:
   - Logo/brand placement
   - Brand personality conveyed
   - Professional vs casual approach

4. ENGAGEMENT ELEMENTS:
   - Attention-grabbing techniques
   - Visual interest factors
   - Text readability and impact

5. STYLE PATTERNS:
   - Creative template style
   - Element positioning patterns
   - Color and font consistency
   - Overall aesthetic approach

Provide your response in a structured format for pattern learning and storage.
  `;
}

// Parse AI analysis response into structured data
function parseAnalysisResponse(analysisText) {
  try {
    // Try to extract JSON-like structure from the response
    const sections = {
      visualStyle: extractSection(analysisText, 'VISUAL STYLE'),
      messagingApproach: extractSection(analysisText, 'MESSAGING APPROACH'),
      designPatterns: extractSection(analysisText, 'DESIGN PATTERNS'),
      humorPersonality: extractSection(analysisText, 'HUMOR/PERSONALITY'),
      effectivenessFactors: extractSection(analysisText, 'EFFECTIVENESS FACTORS')
    };

    return {
      summary: analysisText.substring(0, 500) + '...',
      sections,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error parsing analysis response:', error);
    return {
      summary: analysisText,
      sections: {},
      timestamp: new Date().toISOString(),
      parseError: true
    };
  }
}

// Extract specific section from analysis text
function extractSection(text, sectionName) {
  const regex = new RegExp(`${sectionName}:([\\s\\S]*?)(?=\\d+\\.|$)`, 'i');
  const match = text.match(regex);
  return match ? match[1].trim() : '';
}

// Extract style tags from analysis data
function extractStyleTags(analysisData) {
  const tags = [];
  
  // Extract key terms from each section
  Object.values(analysisData.sections).forEach(section => {
    if (typeof section === 'string') {
      // Extract common style-related terms
      const styleTerms = section.match(/\b(bold|minimal|playful|professional|modern|classic|vibrant|muted|clean|busy|simple|complex)\b/gi);
      if (styleTerms) {
        tags.push(...styleTerms.map(term => term.toLowerCase()));
      }
    }
  });

  // Remove duplicates and return
  return [...new Set(tags)];
}

// Store learned patterns in the database
async function storeLearnedPatterns(analysisData, sourceId, industry) {
  try {
    const patterns = [
      {
        type: 'visual',
        name: 'visual_style_pattern',
        data: analysisData.sections.visualStyle || '',
        confidence: 0.7
      },
      {
        type: 'writing',
        name: 'messaging_pattern',
        data: analysisData.sections.messagingApproach || '',
        confidence: 0.6
      },
      {
        type: 'humor',
        name: 'personality_pattern',
        data: analysisData.sections.humorPersonality || '',
        confidence: 0.5
      }
    ];

    for (const pattern of patterns) {
      if (pattern.data.length > 10) { // Only store meaningful patterns
        await dbHelpers.run(`
          INSERT INTO style_patterns (
            pattern_type, pattern_name, pattern_data, confidence_score, 
            source_type, source_id, industry
          ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
          pattern.type,
          pattern.name,
          JSON.stringify({
            content: pattern.data,
            extracted_at: new Date().toISOString()
          }),
          pattern.confidence,
          'uploaded_ad',
          sourceId,
          industry
        ]);
      }
    }

    console.log(`Stored ${patterns.length} learned patterns for ${sourceId}`);
  } catch (error) {
    console.error('Error storing learned patterns:', error);
  }
}