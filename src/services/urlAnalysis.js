import axios from 'axios';
import * as cheerio from 'cheerio';
import puppeteer from 'puppeteer';
import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();
import { dbHelpers } from '../models/database.js';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Analyze video URL from various platforms
export async function analyzeVideoUrl(url, notes = '') {
  try {
    console.log(`Analyzing video URL: ${url}`);
    
    // Determine platform and extract video info
    const platform = detectPlatform(url);
    const videoInfo = await extractVideoInfo(url, platform);
    
    // Save basic video info to database
    const dbResult = await dbHelpers.run(`
      INSERT INTO trending_videos (
        url, platform, title, description, view_count, engagement_data
      ) VALUES (?, ?, ?, ?, ?, ?)
    `, [
      url,
      platform,
      videoInfo.title,
      videoInfo.description,
      videoInfo.viewCount,
      JSON.stringify(videoInfo.engagementData)
    ]);

    // Analyze the video content
    const analysis = await analyzeVideoContent(videoInfo, notes, platform);
    
    // Update database with analysis
    await dbHelpers.run(`
      UPDATE trending_videos 
      SET analysis_data = ?, style_elements = ?, last_analyzed = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [
      JSON.stringify(analysis.analysisData),
      JSON.stringify(analysis.styleElements),
      dbResult.id
    ]);

    // Store learned patterns
    await storeVideoPatterns(analysis, url, platform);

    return {
      videoId: dbResult.id,
      platform,
      videoInfo,
      analysisData: analysis.analysisData,
      styleElements: analysis.styleElements,
      rawAnalysis: analysis.rawAnalysis
    };

  } catch (error) {
    console.error('Error analyzing video URL:', error);
    throw new Error(`Video analysis failed: ${error.message}`);
  }
}

// Detect platform from URL
function detectPlatform(url) {
  const urlLower = url.toLowerCase();
  
  if (urlLower.includes('tiktok.com')) return 'tiktok';
  if (urlLower.includes('instagram.com')) return 'instagram';
  if (urlLower.includes('youtube.com') || urlLower.includes('youtu.be')) return 'youtube';
  if (urlLower.includes('twitter.com') || urlLower.includes('x.com')) return 'twitter';
  if (urlLower.includes('facebook.com')) return 'facebook';
  
  return 'other';
}

// Extract video information based on platform
async function extractVideoInfo(url, platform) {
  try {
    switch (platform) {
      case 'tiktok':
        return await extractTikTokInfo(url);
      case 'instagram':
        return await extractInstagramInfo(url);
      case 'youtube':
        return await extractYouTubeInfo(url);
      default:
        return await extractGenericVideoInfo(url);
    }
  } catch (error) {
    console.error(`Error extracting ${platform} info:`, error);
    // Return basic info if extraction fails
    return {
      title: 'Video Analysis',
      description: '',
      viewCount: 0,
      engagementData: {}
    };
  }
}

// Extract TikTok video information
async function extractTikTokInfo(url) {
  try {
    const browser = await puppeteer.launch({ 
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
    
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    
    // Extract video metadata
    const videoInfo = await page.evaluate(() => {
      // Try to find video title/description
      const title = document.querySelector('[data-e2e="browse-video-desc"]')?.textContent || 
                   document.querySelector('title')?.textContent || 
                   'TikTok Video';
      
      // Try to find engagement metrics
      const likes = document.querySelector('[data-e2e="like-count"]')?.textContent || '0';
      const comments = document.querySelector('[data-e2e="comment-count"]')?.textContent || '0';
      const shares = document.querySelector('[data-e2e="share-count"]')?.textContent || '0';
      
      return {
        title: title.trim(),
        description: title.trim(),
        likes,
        comments,
        shares
      };
    });

    await browser.close();

    return {
      title: videoInfo.title,
      description: videoInfo.description,
      viewCount: 0,
      engagementData: {
        likes: videoInfo.likes,
        comments: videoInfo.comments,
        shares: videoInfo.shares
      }
    };
  } catch (error) {
    console.error('TikTok extraction error:', error);
    return {
      title: 'TikTok Video',
      description: '',
      viewCount: 0,
      engagementData: {}
    };
  }
}

// Extract Instagram video information
async function extractInstagramInfo(url) {
  try {
    const browser = await puppeteer.launch({ 
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
    
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    
    const videoInfo = await page.evaluate(() => {
      // Try to extract post caption
      const caption = document.querySelector('article h1')?.textContent ||
                     document.querySelector('[data-testid="post-caption"]')?.textContent ||
                     document.querySelector('meta[property="og:description"]')?.content ||
                     'Instagram Video';
      
      return {
        title: caption.substring(0, 100) + '...',
        description: caption
      };
    });

    await browser.close();

    return {
      title: videoInfo.title,
      description: videoInfo.description,
      viewCount: 0,
      engagementData: {}
    };
  } catch (error) {
    console.error('Instagram extraction error:', error);
    return {
      title: 'Instagram Video',
      description: '',
      viewCount: 0,
      engagementData: {}
    };
  }
}

// Extract YouTube video information
async function extractYouTubeInfo(url) {
  try {
    const response = await axios.get(url);
    const $ = cheerio.load(response.data);
    
    const title = $('meta[property="og:title"]').attr('content') || 
                  $('title').text() || 
                  'YouTube Video';
    
    const description = $('meta[property="og:description"]').attr('content') || '';
    
    // Try to extract view count from page
    const viewMatch = response.data.match(/"viewCount":"(\d+)"/);
    const viewCount = viewMatch ? parseInt(viewMatch[1]) : 0;

    return {
      title: title.trim(),
      description: description.trim(),
      viewCount,
      engagementData: {
        viewCount
      }
    };
  } catch (error) {
    console.error('YouTube extraction error:', error);
    return {
      title: 'YouTube Video',
      description: '',
      viewCount: 0,
      engagementData: {}
    };
  }
}

// Extract generic video information
async function extractGenericVideoInfo(url) {
  try {
    const response = await axios.get(url, { timeout: 10000 });
    const $ = cheerio.load(response.data);
    
    const title = $('meta[property="og:title"]').attr('content') || 
                  $('title').text() || 
                  'Video Content';
    
    const description = $('meta[property="og:description"]').attr('content') || '';

    return {
      title: title.trim(),
      description: description.trim(),
      viewCount: 0,
      engagementData: {}
    };
  } catch (error) {
    console.error('Generic extraction error:', error);
    return {
      title: 'Video Content',
      description: '',
      viewCount: 0,
      engagementData: {}
    };
  }
}

// Analyze video content using AI
async function analyzeVideoContent(videoInfo, notes, platform) {
  try {
    const analysisPrompt = `
Analyze this trending ${platform} video and extract creative patterns and style elements that could be applied to ad creation.

Video Title: ${videoInfo.title}
Video Description: ${videoInfo.description}
Platform: ${platform}
${notes ? `Additional Notes: ${notes}` : ''}

Please provide detailed analysis on:

1. CONTENT FORMAT & STRUCTURE:
   - Video format type (talking head, animation, text overlay, etc.)
   - Hook/opening strategy
   - Content progression and pacing
   - Call-to-action approach

2. VISUAL STYLE ELEMENTS:
   - Color scheme and visual aesthetics
   - Text overlay style and positioning
   - Graphic elements and animations
   - Overall visual composition

3. MESSAGING APPROACH:
   - Tone and voice characteristics
   - Humor style (if applicable)
   - Emotional triggers used
   - Key message delivery method

4. TRENDING PATTERNS:
   - Platform-specific features utilized
   - Current trend elements incorporated
   - Engagement optimization techniques
   - Virality factors

5. ADAPTABLE ELEMENTS:
   - Transferable creative patterns
   - Style elements for different industries
   - Format templates that can be replicated
   - Messaging frameworks

Focus on extracting actionable insights that can be applied to creating similar engaging content for advertising purposes.
    `;

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content: "You are an expert creative strategist specializing in analyzing viral video content for advertising applications. Provide detailed, actionable insights that can be used to create effective ad campaigns."
        },
        {
          role: "user",
          content: analysisPrompt
        }
      ],
      max_tokens: 2000,
      temperature: 0.3
    });

    const analysisText = response.choices[0].message.content;
    const analysisData = parseVideoAnalysis(analysisText);
    const styleElements = extractVideoStyleElements(analysisData, videoInfo);

    return {
      analysisData,
      styleElements,
      rawAnalysis: analysisText
    };

  } catch (error) {
    console.error('Error analyzing video content:', error);
    throw new Error(`Content analysis failed: ${error.message}`);
  }
}

// Parse video analysis response
function parseVideoAnalysis(analysisText) {
  try {
    return {
      contentFormat: extractSection(analysisText, 'CONTENT FORMAT'),
      visualStyle: extractSection(analysisText, 'VISUAL STYLE'),
      messagingApproach: extractSection(analysisText, 'MESSAGING APPROACH'),
      trendingPatterns: extractSection(analysisText, 'TRENDING PATTERNS'),
      adaptableElements: extractSection(analysisText, 'ADAPTABLE ELEMENTS'),
      summary: analysisText.substring(0, 500) + '...',
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error parsing video analysis:', error);
    return {
      summary: analysisText,
      timestamp: new Date().toISOString(),
      parseError: true
    };
  }
}

// Extract section from analysis text
function extractSection(text, sectionName) {
  const regex = new RegExp(`${sectionName}[:\\s]*([\\s\\S]*?)(?=\\d+\\.|$)`, 'i');
  const match = text.match(regex);
  return match ? match[1].trim() : '';
}

// Extract style elements from video analysis
function extractVideoStyleElements(analysisData, videoInfo) {
  const elements = [];
  
  // Extract from title and description
  if (videoInfo.title) {
    elements.push({
      type: 'title_style',
      content: videoInfo.title,
      category: 'messaging'
    });
  }

  // Extract style terms from analysis
  Object.entries(analysisData).forEach(([key, value]) => {
    if (typeof value === 'string' && value.length > 20) {
      // Extract trending terms and patterns
      const trendTerms = value.match(/\b(viral|trending|hook|engagement|storytelling|authentic|relatable)\b/gi);
      if (trendTerms) {
        trendTerms.forEach(term => {
          elements.push({
            type: 'trend_element',
            content: term.toLowerCase(),
            category: key,
            context: value.substring(0, 200) + '...'
          });
        });
      }
    }
  });

  return elements;
}

// Store learned patterns from video analysis
async function storeVideoPatterns(analysis, sourceUrl, platform) {
  try {
    const patterns = [
      {
        type: 'structure',
        name: 'content_format_pattern',
        data: analysis.analysisData.contentFormat || '',
        confidence: 0.8
      },
      {
        type: 'visual',
        name: 'trending_visual_pattern',
        data: analysis.analysisData.visualStyle || '',
        confidence: 0.7
      },
      {
        type: 'writing',
        name: 'trending_messaging_pattern',
        data: analysis.analysisData.messagingApproach || '',
        confidence: 0.6
      }
    ];

    for (const pattern of patterns) {
      if (pattern.data.length > 20) {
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
            platform: platform,
            extracted_at: new Date().toISOString()
          }),
          pattern.confidence,
          'trending_video',
          sourceUrl,
          null // Industry will be determined later
        ]);
      }
    }

    console.log(`Stored video patterns for ${sourceUrl}`);
  } catch (error) {
    console.error('Error storing video patterns:', error);
  }
}

export { detectPlatform };