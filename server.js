const express = require('express');
const path = require('path');
const crypto = require('crypto');
require('dotenv').config();

const OpenAI = require('openai');

const app = express();
const PORT = process.env.PORT || 3000;
const MODEL = process.env.OPENAI_MODEL || 'gpt-5.4-mini';

const ADSENSE_CLIENT_ID = process.env.ADSENSE_CLIENT_ID || '';
const ADSENSE_SLOT_ID = process.env.ADSENSE_SLOT_ID || '';

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const hasAI = Boolean(process.env.OPENAI_API_KEY);
const openai = hasAI ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

const COMEDY_TECHNIQUES = [
  {
    id: 'setup_punchline',
    title: 'Setup → Punchline',
    category: 'Stand-up',
    formula: 'Normal setup + sharp turn',
    explanation: 'Build a familiar expectation, then break it with a clean twist.',
    sourceBasis: 'A core joke structure used across stand-up and one-liners.',
    modes: ['standup', 'one_liner']
  },
  {
    id: 'rule_of_three',
    title: 'Rule of Three',
    category: 'Stand-up',
    formula: 'Two patterns + a third surprise',
    explanation: 'The third beat lands because the audience thinks they know the pattern.',
    sourceBasis: 'Classic comedic pattern that creates expectation and release.',
    modes: ['standup', 'one_liner', 'improv']
  },
  {
    id: 'misdirection',
    title: 'Misdirection',
    category: 'Stand-up',
    formula: 'Lead one way + hit another',
    explanation: 'The funny part comes from steering the audience toward the wrong conclusion.',
    sourceBasis: 'Common joke mechanic in stand-up and sketch writing.',
    modes: ['standup', 'one_liner']
  },
  {
    id: 'tags',
    title: 'Tags',
    category: 'Stand-up',
    formula: 'Main joke + extra punchy add-ons',
    explanation: 'Add short follow-up punches after the main line to keep the laugh going.',
    sourceBasis: 'A standard stand-up writing technique for extending a premise.',
    modes: ['standup']
  },
  {
    id: 'callbacks',
    title: 'Callbacks',
    category: 'Stand-up',
    formula: 'Return to an earlier idea later',
    explanation: 'Reusing a prior reference makes the set feel connected and rewarding.',
    sourceBasis: 'A classic technique for building a stronger full set.',
    modes: ['standup', 'improv']
  },
  {
    id: 'observational_specificity',
    title: 'Observational Specificity',
    category: 'Stand-up',
    formula: 'Precise detail + relatable angle',
    explanation: 'Specific details make a joke feel observed instead of generic.',
    sourceBasis: 'Observed specificity is a major ingredient in effective comedy writing.',
    modes: ['standup']
  },
  {
    id: 'act_outs',
    title: 'Act Outs',
    category: 'Stand-up',
    formula: 'Words + physical imitation',
    explanation: 'A quick physical performance can amplify the joke and change the rhythm.',
    sourceBasis: 'Stand-up performers often use act-outs to heighten a bit.',
    modes: ['standup']
  },
  {
    id: 'persona',
    title: 'Persona',
    category: 'Stand-up',
    formula: 'Consistent comedic identity',
    explanation: 'A clear point of view makes the material feel like it comes from a real comic voice.',
    sourceBasis: 'Persona-based comedy is a major tool in stand-up performance.',
    modes: ['standup']
  },
  {
    id: 'premise_selection',
    title: 'Premise Selection',
    category: 'Stand-up',
    formula: 'Choose a strong angle before the joke',
    explanation: 'A good premise is already funny-adjacent before the punchline arrives.',
    sourceBasis: 'A practical writing step in stand-up development.',
    modes: ['standup']
  },
  {
    id: 'yes_and',
    title: 'Yes, And',
    category: 'Improv',
    formula: 'Accept + add',
    explanation: 'Accept the reality of the scene and add something useful to move it forward.',
    sourceBasis: 'The foundational improv acceptance rule.',
    modes: ['improv']
  },
  {
    id: 'strong_offers',
    title: 'Strong Offers',
    category: 'Improv',
    formula: 'Give a clear gift to the scene',
    explanation: 'A strong offer gives your scene partner something specific to work with.',
    sourceBasis: 'Improv training emphasizes offers that are easy to build on.',
    modes: ['improv']
  },
  {
    id: 'platform',
    title: 'Platform',
    category: 'Improv',
    formula: 'Who + what + where',
    explanation: 'The scene becomes funnier when everyone knows the basic reality fast.',
    sourceBasis: 'A standard improv scene-building concept.',
    modes: ['improv']
  },
  {
    id: 'heightening',
    title: 'Heightening',
    category: 'Improv',
    formula: 'Make the idea bigger, not reset it',
    explanation: 'Escalate the weirdness while preserving the scene’s logic.',
    sourceBasis: 'A core improv and sketch skill.',
    modes: ['improv']
  },
  {
    id: 'game_of_scene',
    title: 'Game of the Scene',
    category: 'Improv',
    formula: 'Find the repeating funny pattern',
    explanation: 'The “game” is the unusual behavior or relationship pattern that can be repeated and escalated.',
    sourceBasis: 'A major improv framework used in training and performance.',
    modes: ['improv']
  },
  {
    id: 'justification',
    title: 'Justification',
    category: 'Improv',
    formula: 'Make the weird thing make sense',
    explanation: 'If something strange happens, the scene should treat it as real and justify it.',
    sourceBasis: 'A foundational improv principle for coherence.',
    modes: ['improv']
  },
  {
    id: 'emotional_commitment',
    title: 'Emotional Commitment',
    category: 'Improv',
    formula: 'Mean it like it matters',
    explanation: 'Committing emotionally makes absurd scenes land harder.',
    sourceBasis: 'A standard improv performance principle.',
    modes: ['improv']
  },
  {
    id: 'status',
    title: 'Status',
    category: 'Improv',
    formula: 'High-status or low-status choices',
    explanation: 'Status relationships create instant tension and comic contrast.',
    sourceBasis: 'Frequently used in improv and sketch scenes.',
    modes: ['improv']
  },
  {
    id: 'object_work',
    title: 'Object Work',
    category: 'Improv',
    formula: 'Use the invisible environment clearly',
    explanation: 'Physical specificity helps an empty stage feel real.',
    sourceBasis: 'Common improv craft for grounded scenes.',
    modes: ['improv']
  },
  {
    id: 'editing',
    title: 'Editing',
    category: 'Improv',
    formula: 'Know when to cut the scene',
    explanation: 'Good edits protect the strongest part of the game and avoid over-explaining.',
    sourceBasis: 'A performance skill used to keep improv sharp.',
    modes: ['improv']
  },
  {
    id: 'absurdism',
    title: 'Absurdism',
    category: 'One-liner',
    formula: 'Logical drift + strange conclusion',
    explanation: 'Start in reality, then move one step too far into weirdness.',
    sourceBasis: 'Common in alternative comedy and short-form bits.',
    modes: ['one_liner']
  },
  {
    id: 'wordplay',
    title: 'Wordplay',
    category: 'One-liner',
    formula: 'Double meaning or sound twist',
    explanation: 'The laugh comes from language itself doing something unexpected.',
    sourceBasis: 'A classic short-joke technique.',
    modes: ['one_liner']
  }
];

const rounds = new Map();

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

function roundId() {
  return crypto.randomUUID();
}

function normalizeJSON(text) {
  if (!text) return null;
  const cleaned = String(text)
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {}
    }
    return null;
  }
}

function hasTechniqueInReply(reply, techniqueId) {
  const r = String(reply || '').toLowerCase();
  const checks = {
    setup_punchline: /\b(then|because|instead|turns out|but)\b/.test(r),
    rule_of_three: /(\b(and\b.*){2,})/.test(r),
    misdirection: /\b(actually|except|until|turns out|but)\b/.test(r),
    tags: /[!?]$/.test(r),
    callbacks: /\b(earlier|again|remember|same)\b/.test(r),
    observational_specificity: /(weird|specific|tiny|exactly|literally|always|never|random|awkward)/.test(r),
    act_outs: /\*(.+)\*/.test(r),
    persona: /(i'm the type|honestly|for me|personally|my whole thing)/.test(r),
    premise_selection: /(imagine|picture this|the weird part|here's the thing)/.test(r),
    yes_and: /\b(yes|sure|and|also|absolutely)\b/.test(r),
    strong_offers: /(what if|let's|we should|i'm bringing|your move)/.test(r),
    platform: /(who|what|where|when|why)/.test(r),
    heightening: /(more|bigger|even worse|extreme|harder|wilder)/.test(r),
    game_of_scene: /(again|every time|always|whenever|pattern)/.test(r),
    justification: /(makes sense|because|obviously|of course|that tracks)/.test(r),
    emotional_commitment: /(seriously|genuinely|devastated|thrilled|furious|heartbroken)/.test(r),
    status: /(boss|intern|manager|teacher|king|queen|apologize|permission)/.test(r),
    object_work: /(chair|door|phone|cup|keys|table|desk)/.test(r),
    editing: /(cut|scene|next|move on|hard pivot|wrap it)/.test(r),
    absurdism: /(banana|moon|infinite|wizard|taxes|glitter|universe|donut)/.test(r),
    wordplay: /(pun|word|sound|phrase|double|name)/.test(r)
  };
  return !!checks[techniqueId];
}

async function generateRoundFromAI({ mode, difficulty }) {
  if (!hasAI) {
    return null;
  }

  const roundTypes = ['standup', 'improv', 'one_liner'];
  const effectiveMode = roundTypes.includes(mode) ? mode : pick(roundTypes);
  const pool = COMEDY_TECHNIQUES.filter((t) => t.modes.includes(effectiveMode));
  const focus = shuffle(pool).slice(0, difficulty === 'easy' ? 2 : 3);
  const hiddenCount = focus.length;
  const easyMode = difficulty === 'easy';
  const roundType = effectiveMode;

  const techniqueLines = focus
    .map((t, i) => `${i + 1}. ${t.title} — ${t.formula}. ${t.explanation}`)
    .join('\n');

  const prompt = `
You create one realistic comedy practice round for a training app.

Mode: ${roundType}
Difficulty: ${difficulty}
Hidden techniques:
${techniqueLines}

Return ONLY valid JSON with exactly these keys:
- prompt
- context
- lesson_focus
- weak_example
- average_example
- elite_example
- target_skill
- notes_for_judge
- round_type
- easy_mode
- tech_constraints

Rules:
- Keep the prompt natural and easy to understand.
- For improv mode, make the scene playable and grounded.
- For stand-up mode, make it sound like a stage prompt or next-bit setup.
- For one-liner mode, make it a short comedic writing challenge.
- If easy_mode is true, include 1-2 explicit technique constraints in tech_constraints so the player gets a fair shot.
- Make weak, average, and elite benchmarks clearly different.
- Keep the elite example funny, but not absurdly unreal.
`;

  const response = await openai.responses.create({
    model: MODEL,
    reasoning: { effort: 'low', summary: 'auto' },
    input: [{ role: 'user', content: prompt }]
  });

  const parsed = normalizeJSON(response.output_text);
  if (!parsed || !parsed.prompt || !parsed.weak_example || !parsed.elite_example) {
    return null;
  }

  const normalizedFocus = Array.isArray(parsed.lesson_focus) && parsed.lesson_focus.length
    ? parsed.lesson_focus.slice(0, hiddenCount)
    : focus.map((t) => t.title);

  const normalizedConstraints = Array.isArray(parsed.tech_constraints)
    ? parsed.tech_constraints.slice(0, 3)
    : (easyMode ? normalizedFocus : []);

  return {
    prompt: String(parsed.prompt || ''),
    context: String(parsed.context || ''),
    lesson_focus: normalizedFocus,
    weak_example: String(parsed.weak_example || ''),
    average_example: String(parsed.average_example || ''),
    elite_example: String(parsed.elite_example || ''),
    target_skill: String(parsed.target_skill || ''),
    notes_for_judge: String(parsed.notes_for_judge || ''),
    round_type: String(parsed.round_type || roundType),
    easy_mode: Boolean(parsed.easy_mode ?? easyMode),
    tech_constraints: normalizedConstraints
  };
}

async function judgeRoundFromAI({ round, userReply }) {
  if (!hasAI) {
    return null;
  }

  const judgePrompt = `
You are a strict but helpful comedy coach.

Round type: ${round.round_type}
Difficulty: ${round.easy_mode ? 'easy' : 'standard'}

Hidden techniques:
${(round.lesson_focus || []).map((l, i) => `${i + 1}. ${l}`).join('\n')}

Technique constraints:
${Array.isArray(round.tech_constraints) ? round.tech_constraints.join('\n') : ''}

Scenario:
${round.prompt}

Benchmark replies:
Weak: ${round.weak_example}
Average: ${round.average_example}
Elite: ${round.elite_example}

Student reply:
${userReply}

Return ONLY valid JSON with exactly these keys:
- pass: boolean
- score: number from 0 to 10 with one decimal
- confidence: number from 0 to 10 with one decimal
- naturalness: number from 0 to 10 with one decimal
- specificity: number from 0 to 10 with one decimal
- conversationPotential: number from 0 to 10 with one decimal
- explanation: short string
- betterReply: short improved reply
- selectedLessons: array of short strings
- benchmarks: object with weak, average, elite strings

Rules:
- Be strict but fair.
- For improv, reward acceptance, heightening, justification, emotional commitment, and scene clarity.
- For stand-up, reward setup/punchline, timing, specificity, tags, callbacks, and point of view.
- For one-liners, reward brevity, misdirection, and sharpness.
- If easy mode is on, be a little more generous when technique constraints are clearly attempted.
`;

  const response = await openai.responses.create({
    model: MODEL,
    reasoning: { effort: 'low', summary: 'auto' },
    input: [{ role: 'user', content: judgePrompt }]
  });

  const parsed = normalizeJSON(response.output_text);
  if (!parsed || typeof parsed.pass !== 'boolean' || !parsed.explanation) {
    return null;
  }

  return parsed;
}

app.get('/api/config', (req, res) => {
  res.json({
    model: MODEL,
    aiEnabled: hasAI,
    adsenseClientId: ADSENSE_CLIENT_ID,
    adsenseSlotId: ADSENSE_SLOT_ID,
    defaultMode: 'hybrid',
    defaultDifficulty: 'easy'
  });
});

app.get('/api/lessons', (req, res) => {
  res.json({
    model: MODEL,
    aiEnabled: hasAI,
    lessons: COMEDY_TECHNIQUES
  });
});

app.post('/api/new-round', async (req, res) => {
  if (!hasAI) {
    return res.status(503).end();
  }

  try {
    const { mode, difficulty } = req.body || {};
    const round = await generateRoundFromAI({
      mode: mode || 'improv',
      difficulty: difficulty || 'easy'
    });

    if (!round) {
      return res.status(502).end();
    }

    const id = roundId();
    const saved = {
      id,
      createdAt: Date.now(),
      ...round
    };

    rounds.set(id, saved);

    res.json({
      roundId: id,
      prompt: saved.prompt,
      context: saved.context || '',
      round_type: saved.round_type || 'improv',
      easy_mode: !!saved.easy_mode,
      tech_constraints: Array.isArray(saved.tech_constraints) ? saved.tech_constraints : [],
      meta: {
        hiddenCount: Array.isArray(saved.lesson_focus) ? saved.lesson_focus.length : 0
      }
    });
  } catch (err) {
    console.error('new-round failed:', err.message);
    res.status(500).end();
  }
});

app.post('/api/judge', async (req, res) => {
  if (!hasAI) {
    return res.status(503).end();
  }

  try {
    const { roundId, reply } = req.body || {};
    const round = rounds.get(roundId);
    if (!round) {
      return res.status(400).json({ error: 'Unknown or expired round.' });
    }

    const result = await judgeRoundFromAI({
      round,
      userReply: reply || ''
    });

    if (!result) {
      return res.status(502).end();
    }

    res.json({
      pass: !!result.pass,
      score: Number(result.score ?? 0),
      confidence: Number(result.confidence ?? 0),
      naturalness: Number(result.naturalness ?? 0),
      specificity: Number(result.specificity ?? 0),
      conversationPotential: Number(result.conversationPotential ?? 0),
      explanation: String(result.explanation || ''),
      betterReply: String(result.betterReply || ''),
      selectedLessons: Array.isArray(result.selectedLessons) ? result.selectedLessons : round.lesson_focus,
      benchmarks: result.benchmarks || {
        weak: round.weak_example,
        average: round.average_example,
        elite: round.elite_example
      }
    });
  } catch (err) {
    console.error('judge failed:', err.message);
    res.status(500).end();
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Rizzlingo comedy mode running on http://localhost:${PORT}`);
  console.log(`Using model: ${MODEL}`);
  console.log(`AI status: ${hasAI ? 'enabled' : 'missing'}`);
});
