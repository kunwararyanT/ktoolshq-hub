/**
 * K-CORE — Minimalistic, Zero-Bloat Client-Side Assistant for K Tools HQ
 * 100% client-side, read-only, Shadow DOM isolated, idle-mounted (0 CLS, 0 render-blocking).
 * Tier 1: Instant local intent router & workflow guide (all devices, 0 external calls)
 * Tier 2: Chrome Built-in AI Prompt API (LanguageModel, Desktop Chrome, user-gesture only)
 * Tier 3: Optional Open-Source WebLLM (@mlc-ai/web-llm, Apache-2.0, WebGPU, lazy-loaded via jsDelivr)
 */
(() => {
  'use strict';

  if (window.__K_CORE_MOUNTED__) return;
  window.__K_CORE_MOUNTED__ = true;

  // Set to false to hide the 0.5B WebLLM button and rely on deterministic Instant Brain (+ Chrome AI if present)
  const ENABLE_WEBLLM_BUTTON = true;

  // Public site attribution — leave handles as '' if you don't want handles displayed
  const SITE_META = {
    name: 'K Tools HQ',
    creator: 'Kunwar Aryan Tomar',
    handles: ''
  };

  // Strict internal route allowlist + clean display labels
  const ROUTE_LABELS = {
    '/': 'All Tools',
    '/guides': 'Guides',
    '/about': 'About Us',
    '/privacy': 'Privacy Policy',
    '/terms': 'Terms of Service',
    '/disclaimer': 'Disclaimer',
    '/contact': 'Contact'
  };

  const ALLOWED_ROUTES = new Set([
    '/',
    '/photo-studio',
    '/ai-auto-captions',
    '/image-size-reducer',
    '/ai-background-remover',
    '/safe-zone',
    '/reels-aspect-ratio',
    '/hook-scorer',
    '/shadowban-checker',
    '/dom-scroll',
    '/pdf-unlocker',
    '/remove-metadata',
    '/hz-and-polling',
    '/sens-matcher',
    '/retro-gaming',
    '/gaming-deals',
    '/guides',
    '/about',
    '/privacy',
    '/terms',
    '/disclaimer',
    '/thumbnail-preview',
    '/gali-cricket',
    '/contact'
  ]);

  // Complete K Tools HQ Tool Catalog (Single Source of Truth)
  const TOOLS = [
    {
      path: '/gali-cricket',
      name: 'Gali Cricket: Night Turf',
      category: 'Gaming & Arcade',
      keywords: ['cricket', 'gali', 'box cricket', 'game', 'turf', 'kalesh', 'toss', 'geela', 'sookha', 'chhakka', 'scorecard'],
      summary: 'Free browser-based 11 PM night box cricket game with Geela ya Sookha toss, timing-ring batting and bowling, Catch QTE, Kalesh dispute rounds, synthesized dhol beats, and shareable PNG scorecards.',
      steps: 'Pick 2-Over Match, Chase 24, or Super Over, call Geela ya Sookha, use A/W/D + Space (or mobile buttons) to bat, bowl, and catch, and share your scorecard PNG.',
      tips: 'Toggle Hinglish / English commentary and Sound in the top HUD bar anytime.'
    },
    {
      path: '/thumbnail-preview',
      name: 'YouTube Thumbnail A/B Feed Preview Tester',
      category: 'Creator & Video',
      keywords: ['youtube', 'thumbnail', 'ab', 'a/b', 'preview', 'feed', 'ctr', 'poll', 'compare', 'safe zone', 'squint', 'blind vote'],
      summary: 'Preview up to 3 YouTube thumbnails and titles in Home, Mobile, Sidebar, and Search feeds (dark & light), run blur/grayscale/timestamp checks, blind vote, and export shareable A/B poll PNGs locally.',
      steps: 'Upload or paste Thumbnail A and B (plus optional C), type your titles, switch feed layouts and dark/light theme, toggle Squint Blur or Safe Zone, and download a Poll Card PNG.',
      tips: 'Export a thumbnail from K Photo Studio (/photo-studio) straight into this tool to test legibility before uploading.'
    },
    {
      path: '/photo-studio',
      name: 'K Photo Studio & PSD Editor',
      category: 'Creator & Video',
      keywords: ['psd', 'photoshop', 'photo', 'thumbnail', 'layer', 'crop', 'filter', 'mask', 'brush', 'eyedropper', 'text', 'outline', 'edit image', 'png', 'jpg', 'webp', 'svg'],
      summary: 'Browser-based photo and multi-layer .PSD editor with YouTube/Reels presets, Crop (C), Brush (B), Eyedropper (I), Shape Masks, Per-Layer Adjustments, and local PNG/JPG/WebP/SVG/PSD export.',
      steps: 'Drop an image or .PSD onto the canvas (or press Ctrl+V to paste), pick a canvas preset like 1280×720, edit layers/filters on the right panel, and click Export to save locally.',
      tips: 'Shortcuts: V Select, H/Space Pan, C Crop, B Brush, I Eyedropper, T Add Text, G Grid, Ctrl+Z Undo, Ctrl+Y Redo, Ctrl+D Duplicate.'
    },
    {
      path: '/ai-auto-captions',
      name: 'AI Auto Captions & Video Editor',
      category: 'Creator & Video',
      keywords: ['caption', 'captions', 'subtitle', 'subtitles', 'whisper', 'hormozi', 'mrbeast', 'transcribe', 'video', 'reels', 'shorts', 'trim'],
      summary: 'Generate and style animated short-form subtitles and trim video clips directly in your browser without server uploads or watermarks.',
      steps: 'Load your short-form clip, run local transcription, pick a subtitle style, review timing, and export.',
      tips: 'Pair with Vertical Video Safe Zone Visualizer (/safe-zone) so captions do not sit behind Instagram or Shorts UI buttons.'
    },
    {
      path: '/ai-background-remover',
      name: 'AI Background Remover',
      category: 'Creator & Video',
      keywords: ['background', 'bg', 'remove bg', 'cutout', 'transparent', 'png', 'isolate', 'subject', 'eraser'],
      summary: 'Extract subjects and remove image backgrounds directly in the browser with no account wall.',
      steps: 'Select or drop a photo, wait for local subject extraction, and download the transparent PNG cutout.',
      tips: 'Drop your transparent cutout straight into K Photo Studio (/photo-studio) to build layered YouTube thumbnails.'
    },
    {
      path: '/safe-zone',
      name: 'Vertical Video Safe Zone Visualizer',
      category: 'Creator & Video',
      keywords: ['safe zone', 'safezone', 'overlay', 'ui', 'tiktok', 'instagram', 'reels', 'shorts', 'youtube shorts', 'vertical', 'buttons'],
      summary: 'Preview reference UI overlay templates for TikTok, Instagram Reels, and YouTube Shorts so titles and captions stay visible.',
      steps: 'Upload a frame or preview clip, switch between Reels, Shorts, and TikTok overlays, and verify no key text overlaps the right-side icons or bottom caption bar.',
      tips: 'Use this right before exporting final edits in DaVinci Resolve, CapCut, or K Photo Studio.'
    },
    {
      path: '/reels-aspect-ratio',
      name: 'Video Aspect Ratio & Pixel Calculator',
      category: 'Creator & Video',
      keywords: ['aspect', 'ratio', 'pixel', 'resolution', '16:9', '9:16', '4:5', '1080', '4k', 'dimensions', 'scale'],
      summary: 'Calculate exact proportional pixel dimensions for 9:16, 16:9, 4:5, 1:1, and custom social video resolutions without stretching.',
      steps: 'Pick a target ratio or enter one known dimension (width or height) to compute the exact matching pixel value.',
      tips: 'Standard picks: 1080×1920 for Reels/Shorts, 1080×1350 for IG Portrait, 1280×720 for YouTube Thumbnails.'
    },
    {
      path: '/hook-scorer',
      name: 'Short-Form Hook Scorer',
      category: 'Creator & Video',
      keywords: ['hook', 'retention', 'script', 'intro', 'opening', 'score', 'viral', 'watch time'],
      summary: 'Analyze opening lines with a rule-based heuristic score for short-form retention signals.',
      steps: 'Paste your first 1–2 sentences (the 3-second hook), review the breakdown, and tighten vague words into a clear payoff.',
      tips: 'Combine a strong hook with Caption Risk Checker (/shadowban-checker) before posting.'
    },
    {
      path: '/shadowban-checker',
      name: 'Caption Risk Checker & Sanitizer',
      category: 'Creator & Video',
      keywords: ['shadowban', 'caption risk', 'sanitizer', 'banned words', 'flag', 'flagged', 'trigger', 'censor', 'moderation'],
      summary: 'Scan pasted captions or scripts locally against configurable multilingual word dictionaries and generate replacement wording.',
      steps: 'Paste your caption or script text, review highlighted terms, and apply clean replacements before publishing.',
      tips: 'Runs locally against configurable word lists; it does not connect to social platforms or detect account-level shadowbans.'
    },
    {
      path: '/image-size-reducer',
      name: 'Image Size Reducer & KB Targeter',
      category: 'Files & Images',
      keywords: ['compress', 'kb', 'size', 'reducer', '20kb', '50kb', '100kb', '2mb', 'shrink', 'visa', 'form', 'signature', 'passport'],
      summary: 'Compress photos and signatures toward an exact KB target (like 20 KB, 50 KB, or under 2 MB) with format, quality, and resolution controls.',
      steps: 'Upload your image, type your exact target KB size, adjust output format (JPG/WebP) if needed, and download the compressed file.',
      tips: 'Great for government/exam portal uploads (20–50 KB) and keeping YouTube thumbnails under the 2 MB limit.'
    },
    {
      path: '/pdf-unlocker',
      name: 'PDF Password Unlocker',
      category: 'Files & Security',
      keywords: ['pdf', 'unlock', 'password', 'decrypt', 'bank statement', 'document', 'remove password'],
      summary: 'Remove password protection from a PDF locally when you already know the valid document password.',
      steps: 'Select your encrypted PDF, enter its valid password, and download an unlocked copy without uploading sensitive documents to a server.',
      tips: 'Note: This tool requires the valid password—it does not crack unknown passwords.'
    },
    {
      path: '/remove-metadata',
      name: 'Image EXIF Metadata Remover',
      category: 'Files & Security',
      keywords: ['exif', 'metadata', 'gps', 'location', 'camera', 'scrub', 'strip', 'privacy', 'photo data'],
      summary: 'Inspect supported EXIF photo metadata (camera model, timestamps, GPS fields) and export a re-rendered copy with supported metadata stripped.',
      steps: 'Drop a photo to inspect its readable metadata fields, then click to export a cleaned copy before sharing online.',
      tips: 'Always scrub raw phone photos before posting to public forums or marketplaces.'
    },
    {
      path: '/sens-matcher',
      name: 'FPS Sensitivity Matcher',
      category: 'Gaming & Hardware',
      keywords: ['sens', 'sensitivity', 'edpi', 'cm/360', 'valorant', 'cs2', 'apex', 'bgmi', 'dpi', 'aim', 'convert', 'yaw'],
      summary: 'Convert exact mouse sensitivity across supported FPS games and calculate true eDPI and physical cm/360° desk distance.',
      steps: 'Choose your source game, enter your mouse DPI and in-game sensitivity, pick your target game, and copy the matched sensitivity.',
      tips: 'Keep Windows pointer speed at 6/11 with "Enhance pointer precision" off for consistent muscle memory.'
    },
    {
      path: '/hz-and-polling',
      name: 'Monitor Hz & Mouse Polling Test',
      category: 'Gaming & Hardware',
      keywords: ['hz', 'refresh', 'monitor', 'polling', 'mouse', '1000hz', '4000hz', '8000hz', 'fps', 'display', 'test'],
      summary: 'Measure browser-observed monitor refresh rate and mouse pointer polling activity directly in your browser.',
      steps: 'Open the page on the monitor you want to test, close heavy background tabs, and move your mouse in steady circles inside the test area.',
      tips: 'If your monitor reads 60 Hz instead of 144/240 Hz, check your OS Advanced Display Settings.'
    },
    {
      path: '/gaming-deals',
      name: 'Gaming Deals & Freebies Finder',
      category: 'Gaming & Hardware',
      keywords: ['deals', 'free games', 'giveaway', 'giveaways', 'steam', 'epic', 'discount', 'pc games', 'sale', 'freebies'],
      summary: 'Compare PC game discounts in USD and browse active gaming giveaways across supported stores.',
      steps: 'Browse or filter listed deals and giveaways, then follow the store listing to claim or compare prices.',
      tips: 'Check back weekly for rotating free PC giveaways.'
    },
    {
      path: '/retro-gaming',
      name: 'Retro Arcade Gaming Portal',
      category: 'Gaming & Hardware',
      keywords: ['retro', 'arcade', 'game', 'games', 'play', 'browser game', 'classic'],
      summary: 'Lightweight browser arcade section for quick casual retro-style games.',
      steps: 'Open the arcade hub, pick a game, and play right in your browser with no installs.',
      tips: 'Runs smoothly on both desktop keyboards and mobile screens.'
    },
    {
      path: '/dom-scroll',
      name: 'Domscrool Shopping Simulator',
      category: 'Interactive',
      keywords: ['domscrool', 'doomscroll', 'shopping', 'simulator', 'impulse', 'fake checkout', 'cart', 'satire'],
      summary: 'Satirical 3 AM impulse-buying simulator with an infinite product feed, fake cart, and mock checkout—zero real money spent.',
      steps: 'Scroll the feed, add absurd items to cart, and click through the satirical checkout screen.',
      tips: 'Built purely for fun to curb real late-night impulse buying.'
    },
    {
      path: '/guides',
      name: 'K Tools HQ Guides',
      category: 'Guides',
      keywords: ['guide', 'guides', 'tutorial', 'article', 'learn', 'how to', 'blog', 'docs'],
      summary: 'In-depth technical guides covering browser AI captioning, eDPI & sensitivity math, mouse polling rates, and photo privacy.',
      steps: 'Open /guides and choose the topic matching the utility you are using.',
      tips: 'Great if you want the exact math or settings behind our tools.'
    }
  ];

  // Multi-step Creator & Gamer Workflows
  const WORKFLOWS = [
    {
      keywords: ['thumbnail', 'youtube thumbnail', 'make thumbnail', 'workflow', 'pipeline'],
      title: 'YouTube Thumbnail Pipeline (Free & Local)',
      text: '1) Cut out your subject in AI Background Remover. 2) Open K Photo Studio (1280×720 preset), drop your background + cutout, add bold outlined text, and apply Thumbnail Pop. 3) If the file exceeds 2 MB, shrink it cleanly in Image Size Reducer.',
      links: ['/ai-background-remover', '/photo-studio', '/image-size-reducer']
    },
    {
      keywords: ['reels workflow', 'shorts workflow', 'edit reel', 'viral reel', 'short form'],
      title: 'Reels & Shorts Creator Pipeline',
      text: '1) Verify exact 9:16 dimensions in Aspect Ratio Calculator. 2) Test your opening line in Hook Scorer and clean trigger words in Caption Risk Checker. 3) Add local animated subtitles in AI Auto Captions and check UI overlap in Safe Zone Visualizer.',
      links: ['/hook-scorer', '/shadowban-checker', '/ai-auto-captions', '/safe-zone']
    },
    {
      keywords: ['privacy', 'safe', 'upload', 'server', 'free', 'account', 'login', 'subscription'],
      title: 'Privacy & Access on K Tools HQ',
      text: 'K Tools HQ requires no account, login, or subscription. Most file tools (Photo Studio, Image Reducer, EXIF Remover, PDF Unlocker, Auto Captions) process files directly inside your browser rather than uploading them to a K Tools backend. Check each tool page or Privacy Policy for specifics.',
      links: ['/privacy', '/about']
    }
  ];

  const BLOCKED_INTENTS = /\b(hack|exploit|ddos|sql injection|xss|admin password|admin panel|bypass auth|phishing|scam|steal|malware|crack password|brute force|carding)\b/i;

  const CREATOR_INTENT = /\b(who\s+(created|made|built|owns|runs|developed|founded|designed|is\s+behind)|creator\s+of|founder\s+of|owner\s+of|developer\s+of)\b.*\b(site|website|web|platform|hub|k\s*tools\s*hq|ktoolshq|this|project|tools?)\b|\bwho\s+is\s+the\s+(creator|founder|owner|developer|maker)\b/i;

  const IDENTITY_INTENT = /\b(what\s+are\s+you|who\s+are\s+you|who\s+is\s+k-?core|what\s+is\s+k-?core|why\s+(did\s+)?(he|she|they|kunwar)\s+(create|make|build)\s+you|who\s+(made|built|created)\s+(you|k-?core|this\s+ai|this\s+bot)|are\s+you\s+(a\s+|an\s+)?(human|bot|ai|real|the\s+creator|the\s+owner))\b/i;

  const ACCURACY_INTENT = /\b(accurate|accuracy|reliable|trust\s+you|make\s+mistakes|always\s+right|hallucinate|100%\s+accurate|perfect)\b/i;

  const CONTACT_INTENT = /\b(contact|reach out|email|support|report a bug|feedback)\b/i;

  const STOP_WORDS = new Set([
    'what', 'who', 'how', 'why', 'when', 'where', 'are', 'is', 'am', 'was',
    'you', 'your', 'me', 'my', 'we', 'it', 'its', 'the', 'and', 'for', 'with',
    'can', 'do', 'does', 'this', 'that', 'from', 'about', 'have', 'has', 'be',
    'to', 'of', 'in', 'on', 'at', 'by', 'or', 'an', 'as', 'if', 'so', 'site',
    'website', 'created', 'made', 'built', 'owner', 'creator', 'accurate'
  ]);

  function normalizePath(p) {
    if (!p || p === '/') return '/';
    return p.replace(/\/index\.html$/i, '').replace(/\.html$/i, '').replace(/\/+$/, '') || '/';
  }

  function getCurrentTool() {
    const current = normalizePath(window.location.pathname);
    return TOOLS.find((t) => t.path === current) || null;
  }

  function getContextualChips(currentTool) {
    if (!currentTool) {
      return [
        { label: 'Thumbnail workflow', query: 'How do I make a YouTube thumbnail workflow?' },
        { label: 'Edit a .PSD file', query: 'How do I open and edit a PSD file?' },
        { label: 'Compress to 50 KB', query: 'How do I compress an image to 50 KB?' }
      ];
    }
    if (currentTool.path === '/photo-studio') {
      return [
        { label: 'How to edit a .PSD', query: 'How do I open and export a layered PSD here?' },
        { label: 'Keyboard shortcuts', query: 'What are the keyboard shortcuts in K Photo Studio?' },
        { label: 'Thumbnail pipeline', query: 'Best workflow for a YouTube thumbnail' }
      ];
    }
    if (currentTool.path === '/sens-matcher') {
      return [
        { label: 'How to match sens', query: 'How do I use FPS Sensitivity Matcher?' },
        { label: 'Test mouse polling', query: 'How do I test my monitor Hz and mouse polling rate?' },
        { label: 'Browse guides', query: 'Show me technical guides' }
      ];
    }
    return [
      { label: 'How to use this tool', query: `How do I use ${currentTool.name}?` },
      { label: 'Pro tips', query: `Give me tips for ${currentTool.name}` },
      { label: 'Is my data private?', query: 'Are my files uploaded to any server?' }
    ];
  }

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function hasWholeWord(text, term) {
    return new RegExp(`\\b${escapeRegex(term)}\\b`, 'i').test(text);
  }

  // Deterministic Site-Fact Guard (Runs BEFORE Local LLM / Chrome AI to prevent hallucinations)
  function getDeterministicReply(rawQuery) {
    const q = rawQuery.trim();
    const handleText = SITE_META.handles && SITE_META.handles.trim()
      ? ` (${SITE_META.handles.trim()})`
      : '';

    if (BLOCKED_INTENTS.test(q)) {
      return {
        text: 'I can only help with using K Tools HQ utilities, workflows, and site guides. I have no admin access and cannot assist with security exploits, password cracking, or harmful actions.',
        links: ['/']
      };
    }

    if (CREATOR_INTENT.test(q)) {
      return {
        text: `${SITE_META.name} was created and is maintained by ${SITE_META.creator}${handleText}. I'm K-CORE, the built-in site guide here to help you navigate the tools.`,
        links: ['/about', '/contact']
      };
    }

    if (IDENTITY_INTENT.test(q)) {
      return {
        text: `I'm K-CORE, the built-in read-only assistant on ${SITE_META.name} (created by ${SITE_META.creator}). I was added to help visitors find the right browser tools, learn shortcuts, and follow creator or gamer workflows quickly.`,
        links: ['/about', '/guides']
      };
    }

    if (ACCURACY_INTENT.test(q)) {
      return {
        text: `No AI assistant is 100% accurate—especially lightweight on-device models. My built-in tool links and shortcuts come directly from ${SITE_META.name}'s tool list, while optional Local LLM answers can still make mistakes, so always double-check important outputs directly inside each tool.`,
        links: ['/guides', '/about']
      };
    }

    if (CONTACT_INTENT.test(q)) {
      return {
        text: `For feedback, bug reports, or questions for ${SITE_META.name}, visit the Contact page.`,
        links: ['/contact', '/about']
      };
    }

    return null;
  }

  // Tier 1: Fast Local Retriever & Intent Router (Whole-word matching prevents "100%" -> "100kb")
  function retrieveMatches(rawQuery) {
    const q = rawQuery.toLowerCase().trim();
    const tokens = q
      .split(/[^a-z0-9/]+/)
      .filter((w) => w.length >= 2 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));
    const currentTool = getCurrentTool();

    const scoredTools = TOOLS.map((tool) => {
      let score = 0;
      const hay = `${tool.name} ${tool.category} ${tool.summary} ${tool.keywords.join(' ')}`.toLowerCase();

      for (const kw of tool.keywords) {
        if (kw.includes(' ')) {
          if (q.includes(kw)) score += 6;
        } else if (hasWholeWord(q, kw)) {
          score += 4;
        }
      }

      for (const tok of tokens) {
        if (tok.length < 3) continue;
        if (hasWholeWord(tool.name, tok)) score += 3;
        else if (hasWholeWord(hay, tok)) score += 1;
      }

      const asksAboutCurrentTool =
        currentTool &&
        tool.path === currentTool.path &&
        !/\b(site|website|ktoolshq|k tools hq)\b/i.test(q) &&
        /\b(this tool|here|current|shortcut|hotkey|how do i|how to use|export|layer|crop)\b/i.test(q);
      if (asksAboutCurrentTool) score += 5;

      return { tool, score };
    }).sort((a, b) => b.score - a.score);

    const matchedWorkflow = WORKFLOWS.find((wf) =>
      wf.keywords.some((kw) => (kw.includes(' ') ? q.includes(kw) : hasWholeWord(q, kw)))
    );

    return {
      topTools: scoredTools.filter((x) => x.score > 0).slice(0, 3).map((x) => x.tool),
      workflow: matchedWorkflow || null,
      currentTool
    };
  }

  function answerWithTier1(rawQuery) {
    const fixed = getDeterministicReply(rawQuery);
    if (fixed) return fixed;

    const q = rawQuery.trim();
    if (/^(hi|hello|hey|namaste|yo)\b/i.test(q) && q.length < 24) {
      const cur = getCurrentTool();
      return {
        text: cur
          ? `Hey! I'm K-CORE, your guide on ${SITE_META.name}. You're currently on ${cur.name}. Ask how to use it, request shortcuts, or tell me what you're trying to create.`
          : `Hey! I'm K-CORE, your guide on ${SITE_META.name}. Tell me what you want to do—edit a .PSD, remove a background, shrink an image to 50 KB, or convert FPS sensitivity—and I'll point you straight there.`,
        links: cur ? ['/guides'] : ['/photo-studio', '/ai-background-remover', '/sens-matcher']
      };
    }

    const { topTools, workflow, currentTool } = retrieveMatches(q);

    // Specific shortcut question on Photo Studio
    if (/shortcut|hotkey|keys/i.test(q) && (currentTool?.path === '/photo-studio' || /photo|studio|psd/i.test(q))) {
      const ps = TOOLS.find((t) => t.path === '/photo-studio') || TOOLS[0];
      return {
        text: `K Photo Studio shortcuts:\n${ps.tips}`,
        links: ['/photo-studio']
      };
    }

    if (workflow && (!topTools.length || /workflow|pipeline|private|privacy|upload|free|login|account/i.test(q))) {
      return {
        text: `${workflow.title}\n${workflow.text}`,
        links: workflow.links
      };
    }

    if (topTools.length) {
      const best = topTools[0];
      const wantsTips = /\b(tip|tips|best|better|trick|shortcut)\b/i.test(q);
      const body = wantsTips
        ? `${best.name}: ${best.tips}\n\nHow to use: ${best.steps}`
        : `${best.name} — ${best.summary}\n\nHow to use: ${best.steps}\nTip: ${best.tips}`;
      return {
        text: body,
        links: topTools.map((t) => t.path)
      };
    }

    if (currentTool) {
      return {
        text: `You're on ${currentTool.name}. ${currentTool.summary}\n\nQuick start: ${currentTool.steps}`,
        links: [currentTool.path, '/', '/guides']
      };
    }

    return {
      text: 'I can help you navigate all 17 K Tools HQ utilities—like K Photo Studio (.PSD editor), AI Background Remover, Image Size Reducer, AI Auto Captions, Safe Zone Visualizer, PDF Unlocker, and FPS Sens Matcher. What task are you working on?',
      links: ['/photo-studio', '/image-size-reducer', '/sens-matcher', '/guides']
    };
  }

  // Positive, Grounded System Prompt for Tier 2 (Chrome LanguageModel) & Tier 3 (WebLLM)
  function buildSystemPrompt(currentTool, matchedTools) {
    const contextTools = (matchedTools.length ? matchedTools : TOOLS.slice(0, 6))
      .map((t) => `- ${t.name} (${t.path}): ${t.summary} Steps: ${t.steps} Tips: ${t.tips}`)
      .join('\n');

    return [
      `Site Overview: ${SITE_META.name} (ktoolshq.com) was created by ${SITE_META.creator}. It is a multi-tool hub of 17 free browser utilities for creators, gamers, and file/privacy tasks (including photo/PSD editing, AI captions, background removal, image compression, PDF unlocking, and FPS sensitivity conversion).`,
      `Your role: You are K-CORE, an automated read-only help assistant for visitors using ${SITE_META.name}.`,
      'Rules:',
      '1. Only answer questions about K Tools HQ tools, workflows, shortcuts, and general usage of those tools.',
      '2. Keep replies under 80 words, honest, clear, and beginner-friendly. Never claim 100% accuracy.',
      '3. Stick strictly to the provided facts and tool list. Do not invent features, external URLs, or HTML.',
      currentTool ? `Visitor is currently viewing: ${currentTool.name} (${currentTool.path}).` : 'Visitor is on the K Tools HQ homepage or a general page.',
      'Relevant K Tools HQ utilities:\n' + contextTools
    ].join('\n');
  }

  // Tier 2 & Tier 3 Runtime Controllers (Loaded STRICTLY on User Gesture)
  let activeEngine = 'tier1'; // 'tier1' | 'chrome-ai' | 'webllm'
  let chromeSession = null;
  let webllmEngine = null;
  let webllmLoading = false;

  async function tryInitChromeBuiltInAI(currentTool) {
    if (typeof window.LanguageModel === 'undefined') return false;
    try {
      const opts = {
        expectedInputs: [{ type: 'text', languages: ['en'] }],
        expectedOutputs: [{ type: 'text', languages: ['en'] }]
      };
      const avail = await window.LanguageModel.availability(opts);
      if (avail === 'unavailable' || avail === 'no') return false;

      const sysPrompt = buildSystemPrompt(currentTool, currentTool ? [currentTool] : TOOLS.slice(0, 6));
      try {
        chromeSession = await window.LanguageModel.create({
          ...opts,
          initialPrompts: [{ role: 'system', content: sysPrompt }]
        });
      } catch {
        chromeSession = await window.LanguageModel.create({
          initialPrompts: [{ role: 'system', content: sysPrompt }]
        });
      }
      activeEngine = 'chrome-ai';
      return true;
    } catch {
      return false;
    }
  }

  async function initOptInWebLLM(onProgress) {
    if (webllmEngine) {
      activeEngine = 'webllm';
      return true;
    }
    if (webllmLoading) return false;
    if (!navigator.gpu) {
      throw new Error('WebGPU is not enabled on this browser/device. Instant Site Brain remains active.');
    }

    webllmLoading = true;
    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (!adapter) throw new Error('No compatible WebGPU adapter found on this device.');

      const hasF16 = adapter.features && adapter.features.has('shader-f16');
      const modelId = hasF16
        ? 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC'
        : 'Qwen2.5-0.5B-Instruct-q4f32_1-MLC';

      onProgress('Fetching open-source WebLLM runtime...');
      const webllm = await import('https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.86/+esm');
      webllmEngine = await webllm.CreateMLCEngine(modelId, {
        initProgressCallback: (report) => {
          const pct = typeof report.progress === 'number' ? Math.round(report.progress * 100) : null;
          onProgress(pct !== null ? `Caching local AI (${pct}%)...` : (report.text || 'Loading local AI...'));
        }
      });
      activeEngine = 'webllm';
      return true;
    } finally {
      webllmLoading = false;
    }
  }

  window.addEventListener('pagehide', () => {
    try { chromeSession?.destroy?.(); } catch {}
    chromeSession = null;
  });

  // Mount Shadow DOM Widget after Idle (0 Impact on Initial Paint)
  function mountAssistant() {
    const currentTool = getCurrentTool();
    const isPhotoStudio = normalizePath(window.location.pathname) === '/photo-studio';

    const host = document.createElement('div');
    host.id = 'k-core-assistant-host';
    host.setAttribute('aria-live', 'polite');
    const shadow = host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
      :host {
        all: initial;
        position: fixed;
        ${isPhotoStudio ? 'left: 70px; bottom: 40px;' : 'right: 18px; bottom: 18px;'}
        z-index: 2147483000;
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        contain: layout style;
      }
      * { box-sizing: border-box; margin: 0; padding: 0; }

      /* Minimal Futuristic Orb */
      .orb {
        width: 46px;
        height: 46px;
        border-radius: 50%;
        border: 1px solid rgba(129, 140, 248, 0.55);
        background: radial-gradient(circle at 30% 30%, #312e81 0%, #111118 72%);
        color: #e0e7ff;
        cursor: pointer;
        display: grid;
        place-items: center;
        box-shadow: 0 8px 26px rgba(0, 0, 0, 0.55), 0 0 18px rgba(99, 102, 241, 0.25);
        transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
        position: relative;
      }
      .orb:hover {
        transform: scale(1.06);
        border-color: #a5b4fc;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.65), 0 0 24px rgba(99, 102, 241, 0.45);
      }
      .orb-ring {
        position: absolute;
        inset: -3px;
        border-radius: 50%;
        border: 1px solid rgba(56, 189, 248, 0.35);
        pointer-events: none;
        animation: kPulse 3.2s ease-in-out infinite;
      }
      @keyframes kPulse {
        0%, 100% { opacity: 0.25; transform: scale(1); }
        50% { opacity: 0.7; transform: scale(1.06); }
      }

      /* HUD Drawer */
      .panel {
        position: absolute;
        bottom: 58px;
        ${isPhotoStudio ? 'left: 0;' : 'right: 0;'}
        width: min(360px, calc(100vw - 24px));
        max-height: min(520px, calc(100vh - 100px));
        background: rgba(12, 12, 18, 0.96);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        border: 1px solid rgba(99, 102, 241, 0.35);
        border-radius: 16px;
        box-shadow: 0 22px 60px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255, 255, 255, 0.04) inset;
        display: none;
        flex-direction: column;
        overflow: hidden;
        color: #f4f4f6;
      }
      .panel.open { display: flex; }

      .hud-head {
        padding: 11px 14px;
        border-bottom: 1px solid #232333;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        background: rgba(20, 20, 30, 0.85);
      }
      .hud-title {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 0.82rem;
        font-weight: 800;
        letter-spacing: 0.04em;
      }
      .hud-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #34d399;
        box-shadow: 0 0 8px #34d399;
      }
      .mode-pill {
        font-size: 0.64rem;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 999px;
        background: rgba(99, 102, 241, 0.16);
        border: 1px solid rgba(99, 102, 241, 0.35);
        color: #c7d2fe;
      }
      .head-btns {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .icon-btn {
        width: 28px;
        height: 28px;
        border-radius: 7px;
        border: 1px solid transparent;
        background: transparent;
        color: #a1a1b5;
        cursor: pointer;
        display: grid;
        place-items: center;
        font-size: 0.85rem;
      }
      .icon-btn:hover { background: #232332; color: #fff; }
      .icon-btn.on { color: #38bdf8; border-color: rgba(56, 189, 248, 0.4); background: rgba(56, 189, 248, 0.1); }

      .messages {
        flex: 1;
        overflow-y: auto;
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        scrollbar-width: thin;
        scrollbar-color: #32324a transparent;
      }
      .messages::-webkit-scrollbar { width: 6px; }
      .messages::-webkit-scrollbar-track { background: transparent; }
      .messages::-webkit-scrollbar-thumb { background: #32324a; border-radius: 999px; }
      .messages::-webkit-scrollbar-thumb:hover { background: #4a4a6a; }

      .msg {
        max-width: 90%;
        padding: 9px 11px;
        border-radius: 12px;
        font-size: 0.8rem;
        line-height: 1.5;
        white-space: pre-wrap;
        word-break: break-word;
      }
      .msg.bot {
        align-self: flex-start;
        background: #181824;
        border: 1px solid #27273a;
        color: #e4e4ec;
      }
      .msg.user {
        align-self: flex-end;
        background: linear-gradient(135deg, #4f46e5, #6366f1);
        color: #fff;
      }
      .link-row {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 8px;
      }
      .tool-link {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 4px 9px;
        border-radius: 7px;
        background: rgba(99, 102, 241, 0.16);
        border: 1px solid rgba(129, 140, 248, 0.35);
        color: #c7d2fe;
        font-size: 0.72rem;
        font-weight: 700;
        text-decoration: none;
      }
      .tool-link:hover { background: rgba(99, 102, 241, 0.3); color: #fff; }

      .chips {
        padding: 6px 12px 8px;
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        border-top: 1px solid rgba(39, 39, 54, 0.65);
      }
      .chip {
        padding: 4px 9px;
        border-radius: 999px;
        border: 1px solid #2a2a3d;
        background: #161622;
        color: #c4c4d6;
        font-size: 0.7rem;
        font-weight: 600;
        cursor: pointer;
      }
      .chip:hover { border-color: #6366f1; color: #fff; }

      .upgrade-bar {
        padding: 6px 12px;
        background: rgba(24, 24, 36, 0.9);
        border-top: 1px solid #232333;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 0.69rem;
        color: #9ca3af;
      }
      .upgrade-btn {
        padding: 3px 8px;
        border-radius: 6px;
        border: 1px solid rgba(56, 189, 248, 0.4);
        background: rgba(56, 189, 248, 0.12);
        color: #7dd3fc;
        font-size: 0.68rem;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
      }
      .upgrade-btn:hover:not(:disabled) { background: rgba(56, 189, 248, 0.24); }
      .upgrade-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .composer {
        padding: 9px 10px;
        border-top: 1px solid #232333;
        display: flex;
        align-items: center;
        gap: 6px;
        background: #101018;
      }
      .composer input {
        flex: 1;
        min-width: 0;
        height: 34px;
        border-radius: 9px;
        border: 1px solid #2a2a3d;
        background: #181824;
        color: #f4f4f6;
        padding: 0 10px;
        font-size: 0.8rem;
        outline: none;
      }
      .composer input:focus { border-color: #6366f1; }
      .send-btn {
        height: 34px;
        padding: 0 12px;
        border-radius: 9px;
        border: none;
        background: linear-gradient(135deg, #4f46e5, #6366f1);
        color: #fff;
        font-size: 0.78rem;
        font-weight: 700;
        cursor: pointer;
      }
      .send-btn:disabled { opacity: 0.45; cursor: not-allowed; }

      @media (prefers-reduced-motion: reduce) {
        .orb-ring { animation: none; }
      }
    `;

    // Build Minimal UI via safe DOM calls
    const panel = document.createElement('section');
    panel.className = 'panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'K-CORE Site Assistant');

    const head = document.createElement('div');
    head.className = 'hud-head';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'hud-title';
    const dot = document.createElement('span');
    dot.className = 'hud-dot';
    const titleText = document.createElement('span');
    titleText.textContent = 'K-CORE';
    const modePill = document.createElement('span');
    modePill.className = 'mode-pill';
    modePill.textContent = 'Instant';
    titleWrap.append(dot, titleText, modePill);

    const headBtns = document.createElement('div');
    headBtns.className = 'head-btns';

    let voiceReplies = false;
    const ttsBtn = document.createElement('button');
    ttsBtn.type = 'button';
    ttsBtn.className = 'icon-btn';
    ttsBtn.title = 'Toggle voice replies (muted by default)';
    ttsBtn.setAttribute('aria-label', 'Toggle voice replies');
    ttsBtn.textContent = '🔇';
    ttsBtn.addEventListener('click', () => {
      voiceReplies = !voiceReplies;
      ttsBtn.classList.toggle('on', voiceReplies);
      ttsBtn.textContent = voiceReplies ? '🔊' : '🔇';
      if (!voiceReplies) window.speechSynthesis?.cancel?.();
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'icon-btn';
    closeBtn.title = 'Close (Esc)';
    closeBtn.setAttribute('aria-label', 'Close assistant');
    closeBtn.textContent = '✕';

    headBtns.append(ttsBtn, closeBtn);
    head.append(titleWrap, headBtns);

    const messagesEl = document.createElement('div');
    messagesEl.className = 'messages';

    const chipsEl = document.createElement('div');
    chipsEl.className = 'chips';

    const upgradeBar = document.createElement('div');
    upgradeBar.className = 'upgrade-bar';
    const upgradeLabel = document.createElement('span');
    upgradeLabel.textContent = 'Read-only guide • 0 uploads';
    const upgradeBtn = document.createElement('button');
    upgradeBtn.type = 'button';
    upgradeBtn.className = 'upgrade-btn';
    upgradeBtn.textContent = 'Enable Local AI';
    upgradeBtn.title = 'Optional: run open-source local AI via WebGPU (cached once in browser)';

    const canOfferAI =
      typeof window.LanguageModel !== 'undefined' ||
      (ENABLE_WEBLLM_BUTTON && Boolean(navigator.gpu));
    if (!canOfferAI) {
      upgradeBtn.style.display = 'none';
    }
    upgradeBar.append(upgradeLabel, upgradeBtn);

    const composer = document.createElement('form');
    composer.className = 'composer';

    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 300;
    input.placeholder = 'Ask about any tool or workflow...';
    input.setAttribute('aria-label', 'Ask K-CORE');

    // Prevent typed keys (Space, C, V, B, Backspace, etc.) from triggering host page shortcuts
    ['keydown', 'keyup', 'keypress'].forEach((evt) => {
      input.addEventListener(evt, (e) => {
        if (evt === 'keydown' && e.key === 'Escape') {
          togglePanel(false);
          e.stopPropagation();
          return;
        }
        if (evt === 'keydown' && e.altKey && e.key.toLowerCase() === 'k') {
          e.preventDefault();
          togglePanel(false);
          e.stopPropagation();
          return;
        }
        e.stopPropagation();
      });
    });

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    let micBtn = null;
    if (SpeechRec) {
      micBtn = document.createElement('button');
      micBtn.type = 'button';
      micBtn.className = 'icon-btn';
      micBtn.title = 'Voice input';
      micBtn.setAttribute('aria-label', 'Speak your question');
      micBtn.textContent = '🎤';
      micBtn.addEventListener('click', () => {
        try {
          const rec = new SpeechRec();
          rec.lang = 'en-US';
          rec.interimResults = false;
          micBtn.classList.add('on');
          rec.onresult = (ev) => {
            const transcript = ev.results?.[0]?.[0]?.transcript || '';
            if (transcript) {
              input.value = transcript.slice(0, 300);
              composer.requestSubmit();
            }
          };
          rec.onend = () => micBtn.classList.remove('on');
          rec.onerror = () => micBtn.classList.remove('on');
          rec.start();
        } catch {
          micBtn.classList.remove('on');
        }
      });
    }

    const sendBtn = document.createElement('button');
    sendBtn.type = 'submit';
    sendBtn.className = 'send-btn';
    sendBtn.textContent = 'Send';

    if (micBtn) composer.append(input, micBtn, sendBtn);
    else composer.append(input, sendBtn);

    panel.append(head, messagesEl, chipsEl, upgradeBar, composer);

    // Orb Button
    const orb = document.createElement('button');
    orb.type = 'button';
    orb.className = 'orb';
    orb.title = 'K-CORE Assistant (Alt+K)';
    orb.setAttribute('aria-label', 'Open K-CORE Site Assistant');
    orb.setAttribute('aria-expanded', 'false');

    const ring = document.createElement('span');
    ring.className = 'orb-ring';

    const orbSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    orbSvg.setAttribute('width', '20');
    orbSvg.setAttribute('height', '20');
    orbSvg.setAttribute('viewBox', '0 0 24 24');
    orbSvg.setAttribute('fill', 'none');
    orbSvg.setAttribute('stroke', 'currentColor');
    orbSvg.setAttribute('stroke-width', '2');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M12 2 14.8 9.2 22 12 14.8 14.8 12 22 9.2 14.8 2 12 9.2 9.2 12 2Z');
    orbSvg.appendChild(path);
    orb.append(ring, orbSvg);

    shadow.append(style, panel, orb);
    document.body.appendChild(host);

    // Safe Message Rendering (Strictly textContent + Allowlisted Route Buttons)
    function appendMessage(role, text, links = []) {
      const bubble = document.createElement('div');
      bubble.className = `msg ${role}`;
      bubble.textContent = text;

      const validLinks = [...new Set(links)].filter((href) => ALLOWED_ROUTES.has(href));
      if (role === 'bot' && validLinks.length) {
        const row = document.createElement('div');
        row.className = 'link-row';
        for (const href of validLinks.slice(0, 3)) {
          const tool = TOOLS.find((t) => t.path === href);
          const label = tool ? tool.name : (ROUTE_LABELS[href] || href.replace('/', ''));
          const a = document.createElement('a');
          a.className = 'tool-link';
          a.href = href;
          a.textContent = `${label} →`;
          row.appendChild(a);
        }
        bubble.appendChild(row);
      }

      messagesEl.appendChild(bubble);
      messagesEl.scrollTop = messagesEl.scrollHeight;

      if (role === 'bot' && voiceReplies && window.speechSynthesis) {
        try {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(text.slice(0, 260));
          u.rate = 1.05;
          window.speechSynthesis.speak(u);
        } catch {}
      }
      return bubble;
    }

    // Seed Greeting + Contextual Chips Once Opened
    let initialized = false;
    function ensureIntro() {
      if (initialized) return;
      initialized = true;
      const intro = currentTool
        ? `K-CORE online. You're in ${currentTool.name}. Ask how to use any feature, grab shortcuts, or explore other K Tools HQ utilities.`
        : `K-CORE online. Tell me what you want to create, edit, compress, or test on K Tools HQ and I'll guide you step by step.`;
      appendMessage('bot', intro);

      getContextualChips(currentTool).forEach((chip) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip';
        b.textContent = chip.label;
        b.addEventListener('click', () => handleQuery(chip.query));
        chipsEl.appendChild(b);
      });
    }

    function togglePanel(forceState) {
      const next = typeof forceState === 'boolean' ? forceState : !panel.classList.contains('open');
      panel.classList.toggle('open', next);
      orb.setAttribute('aria-expanded', String(next));
      if (next) {
        ensureIntro();
        setTimeout(() => input.focus(), 40);
      }
    }

    orb.addEventListener('click', () => togglePanel());
    closeBtn.addEventListener('click', () => togglePanel(false));

    // Opt-In Local AI Upgrade Button (User Gesture Required)
    upgradeBtn.addEventListener('click', async () => {
      upgradeBtn.disabled = true;
      upgradeLabel.textContent = 'Checking on-device AI...';

      // Prefer Tier 2 Chrome Built-In AI (0 MB download from web)
      const chromeOk = await tryInitChromeBuiltInAI(currentTool);
      if (chromeOk) {
        modePill.textContent = 'Chrome AI';
        upgradeLabel.textContent = 'On-device Chrome AI active';
        upgradeBtn.textContent = 'Active';
        appendMessage('bot', 'Upgraded to Chrome built-in on-device AI. Ask anything about K Tools HQ.');
        return;
      }

      if (!ENABLE_WEBLLM_BUTTON) {
        upgradeLabel.textContent = 'Instant Site Brain active';
        upgradeBtn.style.display = 'none';
        return;
      }

      // Fallback to Tier 3 Open-Source WebLLM (WebGPU)
      try {
        await initOptInWebLLM((statusText) => {
          upgradeLabel.textContent = statusText;
        });
        modePill.textContent = 'Local LLM';
        upgradeLabel.textContent = 'Qwen 0.5B cached locally (WebGPU)';
        upgradeBtn.textContent = 'Active';
        appendMessage('bot', 'Local open-source AI is ready and cached in your browser. Ask me anything about K Tools HQ.');
      } catch (err) {
        upgradeLabel.textContent = err?.message || 'Local AI unavailable; Instant Brain active';
        upgradeBtn.textContent = 'Retry';
        upgradeBtn.disabled = false;
      }
    });

    // Query Handler with Deterministic Site-Fact Guards + Safe Fallbacks
    let busy = false;
    let lastSubmitAt = 0;

    async function handleQuery(rawText) {
      const query = String(rawText || '').trim().slice(0, 300);
      if (!query || busy) return;
      const now = Date.now();
      if (now - lastSubmitAt < 550) return;
      lastSubmitAt = now;

      busy = true;
      sendBtn.disabled = true;
      appendMessage('user', query);

      // Handle blocked, creator, identity, accuracy, and contact queries deterministically
      const fixedReply = getDeterministicReply(query);
      if (fixedReply) {
        appendMessage('bot', fixedReply.text, fixedReply.links);
        busy = false;
        sendBtn.disabled = false;
        return;
      }

      const { topTools, workflow } = retrieveMatches(query);
      const suggestedLinks = workflow ? workflow.links : topTools.map((t) => t.path);

      // Tier 2: Chrome Built-in LanguageModel
      if (activeEngine === 'chrome-ai' && chromeSession) {
        const thinking = appendMessage('bot', 'Thinking locally...');
        try {
          const reply = await chromeSession.prompt(query);
          thinking.remove();
          appendMessage('bot', String(reply || '').trim().slice(0, 700) || answerWithTier1(query).text, suggestedLinks);
        } catch {
          thinking.remove();
          const fallback = answerWithTier1(query);
          appendMessage('bot', fallback.text, fallback.links);
        }
        busy = false;
        sendBtn.disabled = false;
        return;
      }

      // Tier 3: Open-Source WebLLM (Local RAG over K Tools HQ catalog)
      if (activeEngine === 'webllm' && webllmEngine) {
        const thinking = appendMessage('bot', 'Generating locally on GPU...');
        try {
          const sys = buildSystemPrompt(currentTool, topTools);
          const completion = await webllmEngine.chat.completions.create({
            messages: [
              { role: 'system', content: sys },
              { role: 'user', content: query }
            ],
            max_tokens: 180,
            temperature: 0.15
          });
          const reply = completion?.choices?.[0]?.message?.content?.trim();
          thinking.remove();
          appendMessage('bot', reply ? reply.slice(0, 700) : answerWithTier1(query).text, suggestedLinks);
        } catch {
          thinking.remove();
          const fallback = answerWithTier1(query);
          appendMessage('bot', fallback.text, fallback.links);
        }
        busy = false;
        sendBtn.disabled = false;
        return;
      }

      // Tier 1: Instant Site Brain (0 ms, works on every device)
      const res = answerWithTier1(query);
      appendMessage('bot', res.text, res.links);
      busy = false;
      sendBtn.disabled = false;
    }

    composer.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = input.value;
      input.value = '';
      handleQuery(val);
    });

    // Global Keyboard Shortcuts (Alt+K toggle, Esc close)
    window.addEventListener('keydown', (e) => {
      if (e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        togglePanel();
      } else if (e.key === 'Escape' && panel.classList.contains('open')) {
        togglePanel(false);
      }
    });
  }

  // Idle-Deferred Mount so Lighthouse FCP, LCP, TBT, and CLS stay untouched
  function scheduleMount() {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(mountAssistant, { timeout: 2500 });
    } else {
      setTimeout(mountAssistant, 1200);
    }
  }

  if (document.readyState === 'complete') {
    scheduleMount();
  } else {
    window.addEventListener('load', scheduleMount, { once: true });
  }
})();
