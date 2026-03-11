import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import cors from 'cors';
import * as cheerio from 'cheerio';
import { GoogleGenAI, Type } from '@google/genai';

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Initialize Gemini
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// AI Analysis Engine
async function analyzeContent(html: string) {
  try {
    const $ = cheerio.load(html);
    
    // Simplify DOM for AI analysis (remove scripts, styles, svgs to save tokens)
    $('script, style, svg, iframe, noscript').remove();
    
    // Extract a simplified representation of the body
    const simplifiedBody = $('body').html() || '';
    
    // Truncate to avoid exceeding token limits if it's massive
    const truncatedBody = simplifiedBody.substring(0, 100000);

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Analyze the following HTML structure and identify CSS selectors for elements that are likely to be:
      1. Advertisements (ads)
      2. Intrusive pop-ups or overlays
      3. Non-essential sidebars or footers that distract from the main content.
      
      Return a JSON object with a list of CSS selectors to remove.
      
      HTML:
      ${truncatedBody}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            selectorsToRemove: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of CSS selectors for ads, popups, and intrusive elements."
            },
            removedCounts: {
              type: Type.OBJECT,
              properties: {
                ads: { type: Type.INTEGER },
                popups: { type: Type.INTEGER },
                other: { type: Type.INTEGER }
              }
            }
          },
          required: ["selectorsToRemove", "removedCounts"]
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    return result;
  } catch (error) {
    console.error("AI Analysis Error:", error);
    return { selectorsToRemove: [], removedCounts: { ads: 0, popups: 0, other: 0 } };
  }
}

// API Routes
app.get('/api/v1/clean', async (req, res) => {
  const targetUrl = req.query.url as string;
  const format = (req.query.format as string) || 'html';
  const removeScripts = req.query.remove_scripts !== 'false'; // default true

  if (!targetUrl) {
    return res.status(400).json({ error: 'URL parameter is required' });
  }

  try {
    // 1. Fetch Content
    const response = await fetch(targetUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });
    
    if (!response.ok) {
      throw new Error(`Failed to fetch URL: ${response.status} ${response.statusText}`);
    }

    const html = await response.text();
    const $ = cheerio.load(html);
    const originalTitle = $('title').text() || targetUrl;

    // 2. AI Analysis
    const analysisResult = await analyzeContent(html);
    const selectorsToRemove = analysisResult.selectorsToRemove || [];
    
    // 3. Sanitization Layer
    if (removeScripts) {
      $('script').remove();
    }
    
    // Remove AI-identified intrusive elements
    selectorsToRemove.forEach((selector: string) => {
      try {
        $(selector).remove();
      } catch (e) {
        // Ignore invalid selectors returned by AI
        console.warn(`Invalid selector from AI: ${selector}`);
      }
    });

    // Basic heuristic cleanup as fallback
    $('.ad, .ads, .advertisement, [id^="ad-"], [class*="popup"], .cookie-banner, .modal').remove();

    // 4. Response Formatting
    if (format === 'json') {
      const mainContent = $('article, main, .content, #content').first().html() || $('body').html() || '';
      
      return res.json({
        url: targetUrl,
        title: originalTitle,
        processed_at: new Date().toISOString(),
        content: {
          html: $.html(),
          text: $('body').text().replace(/\\s+/g, ' ').trim(),
          main_content: mainContent
        },
        removed: analysisResult.removedCounts || { ads: 0, popups: 0, malicious_scripts: removeScripts ? 1 : 0 }
      });
    }

    // Default HTML response
    // Inject some metadata
    $('head').append('<meta name="x-processed-by" content="AI Content Sanitizer v1.0">');
    
    res.send($.html());

  } catch (error: any) {
    console.error('Error processing URL:', error);
    res.status(500).json({ error: error.message || 'Internal server error' });
  }
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
