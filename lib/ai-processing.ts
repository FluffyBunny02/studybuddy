export interface ProcessedDocumentData {
  summary: string;
  concepts: Array<{ name: string; desc: string }>;
  definitions: Array<{ term: string; def: string }>;
  notes: string[];
}

export function parseAIJSON(text: string): any {
  let clean = text.trim();
  
  // Strip markdown code blocks if present
  if (clean.startsWith("```")) {
    const lines = clean.split("\n");
    if (lines[0].startsWith("```")) {
      lines.shift();
    }
    if (lines[lines.length - 1].startsWith("```")) {
      lines.pop();
    }
    clean = lines.join("\n").trim();
  }

  // Extract JSON structure if there is extra text outside the braces or brackets
  const firstBrace = clean.indexOf("{");
  const lastBrace = clean.lastIndexOf("}");
  const firstBracket = clean.indexOf("[");
  const lastBracket = clean.lastIndexOf("]");
  
  if (firstBrace !== -1 && lastBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
    clean = clean.substring(firstBrace, lastBrace + 1);
  } else if (firstBracket !== -1 && lastBracket !== -1) {
    clean = clean.substring(firstBracket, lastBracket + 1);
  }
  
  return JSON.parse(clean);
}

function normalizeText(text: string) {
  return text
    .replace(/\s+/g, ' ')
    .replace(/([.,;:!?])(?=\S)/g, '$1 ')
    .trim();
}

function extractSentences(text: string) {
  return normalizeText(text)
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

const STOP_WORDS = new Set([
  "the", "and", "a", "of", "to", "in", "is", "that", "it", "on", "for", "with", "as", "was", "were", "this", "that",
  "project", "proposal", "midyear", "study", "buddy", "studybuddy", "document", "subject", "chapter", "section", "page",
  "stitch", "foundations", "introduction", "summary", "conclusion", "appendix", "table", "content", "version", "date",
  "author", "class", "grade", "school", "university", "college", "course", "notes", "material", "textbook", "guide"
]);

const DEFINITION_PATTERNS = [
  /\b([a-zA-Z\s]{3,50})\b\s+is\s+defined\s+as\s+(.+)/i,
  /\b([a-zA-Z\s]{3,50})\b\s+refers\s+to\s+(.+)/i,
  /\b([a-zA-Z\s]{3,50})\b\s+is\s+the\s+process\s+of\s+(.+)/i,
  /\b([a-zA-Z\s]{3,50})\b\s+is\s+a\s+type\s+of\s+(.+)/i,
  /\b([a-zA-Z\s]{3,50})\b\s+is\s+the\s+(?:study|science|structure)\s+of\s+(.+)/i,
  /\b([a-zA-Z\s]{3,50})\b\s+means\s+(.+)/i,
  /\b([a-zA-Z\s]{3,50})\b\s+is\s+an?\s+(.+)/i
];

function buildConceptsFromSentences(sentences: string[]) {
  const termSentences = new Map<string, string>();
  const termCounts = new Map<string, number>();
  
  const topicPattern = /\b([A-Z][a-zA-Z]{3,}(?:\s+[A-Z][a-zA-Z]{3,})*)\b/g;

  sentences.forEach((sentence) => {
    if (sentence.split(/\s+/).length < 5) return;
    
    let match;
    topicPattern.lastIndex = 0;
    while ((match = topicPattern.exec(sentence)) !== null) {
      const term = match[1];
      const lowerTerm = term.toLowerCase();
      
      if (STOP_WORDS.has(lowerTerm) || lowerTerm.split(/\s+/).some(w => STOP_WORDS.has(w))) {
        continue;
      }
      
      termCounts.set(term, (termCounts.get(term) || 0) + 1);
      
      const existing = termSentences.get(term);
      if (!existing || sentence.length > existing.length) {
        termSentences.set(term, sentence);
      }
    }
  });

  const sortedTerms = Array.from(termCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([term]) => term);

  const result = [];
  for (const term of sortedTerms) {
    const desc = termSentences.get(term);
    if (desc) {
      result.push({ name: term, desc });
    }
    if (result.length >= 4) break;
  }

  return result;
}

function buildDefinitionsFromSentences(sentences: string[]) {
  const definitions: Array<{ term: string; def: string }> = [];
  const seenTerms = new Set<string>();

  for (const sentence of sentences) {
    if (sentence.split(/\s+/).length < 5) continue;
    
    for (const pattern of DEFINITION_PATTERNS) {
      const match = sentence.match(pattern);
      if (match) {
        const term = match[1].trim();
        const def = sentence;
        
        const cleanTerm = term.replace(/^(the|a|an)\s+/i, "");
        if (cleanTerm.length > 2 && cleanTerm.length < 40 && !seenTerms.has(cleanTerm.toLowerCase())) {
          seenTerms.add(cleanTerm.toLowerCase());
          definitions.push({
            term: cleanTerm.charAt(0).toUpperCase() + cleanTerm.slice(1),
            def
          });
          break;
        }
      }
    }
    if (definitions.length >= 4) break;
  }

  if (definitions.length < 4) {
    const fallbackPattern = /\b([A-Z][a-zA-Z]{2,}(?:\s+[a-zA-Z]{3,}){0,2})\s+(is|are)\s+(.+)/;
    for (const sentence of sentences) {
      if (sentence.split(/\s+/).length < 6) continue;
      const match = sentence.match(fallbackPattern);
      if (match) {
        const term = match[1].trim();
        const def = sentence;
        const cleanTerm = term.replace(/^(the|a|an)\s+/i, "");
        if (cleanTerm.length > 2 && cleanTerm.length < 40 && !seenTerms.has(cleanTerm.toLowerCase())) {
          seenTerms.add(cleanTerm.toLowerCase());
          definitions.push({
            term: cleanTerm.charAt(0).toUpperCase() + cleanTerm.slice(1),
            def
          });
        }
      }
      if (definitions.length >= 4) break;
    }
  }

  if (definitions.length < 4) {
    for (const sentence of sentences) {
      if (sentence.split(/\s+/).length < 5) continue;
      const parts = sentence.split(/,|;|:/).map(p => p.trim()).filter(p => p.length > 10);
      for (const part of parts) {
        const words = part.split(/\s+/);
        if (words.length >= 3 && words.length <= 15) {
          const term = words.slice(0, 2).join(" ").replace(/[^a-zA-Z\s]/g, "").trim();
          if (term.length > 3 && term.length < 30 && !seenTerms.has(term.toLowerCase())) {
            seenTerms.add(term.toLowerCase());
            definitions.push({
              term: term.charAt(0).toUpperCase() + term.slice(1),
              def: sentence
            });
          }
        }
        if (definitions.length >= 4) break;
      }
      if (definitions.length >= 4) break;
    }
  }

  return definitions.slice(0, 4);
}

export function buildStudyGuideFromText(name: string, subject: string, text: string): ProcessedDocumentData {
  const sentences = extractSentences(text || `${name} ${subject} study material`);
  const concepts = buildConceptsFromSentences(sentences);
  const definitions = buildDefinitionsFromSentences(sentences);

  const selectedSentences: string[] = [];
  if (sentences.length > 0) {
    const indices = [
      Math.floor(sentences.length * 0.1),
      Math.floor(sentences.length * 0.4),
      Math.floor(sentences.length * 0.7)
    ];
    
    const uniqueIndices = Array.from(new Set(indices))
      .filter(idx => idx >= 0 && idx < sentences.length);
      
    uniqueIndices.forEach(idx => {
      if (sentences[idx].split(/\s+/).length >= 5) {
        selectedSentences.push(sentences[idx]);
      }
    });
    
    let i = 0;
    while (selectedSentences.length < Math.min(3, sentences.length) && i < sentences.length) {
      if (!selectedSentences.includes(sentences[i]) && sentences[i].split(/\s+/).length >= 5) {
        selectedSentences.push(sentences[i]);
      }
      i++;
    }
  }

  const summary = [
    `### Summary of ${name}`,
    `This document focuses on core ideas in **${subject}** and organizes the material into practical study points.`,
    ...selectedSentences.map((sentence) => `- ${sentence}`)
  ].join('\n');

  const notes = [
    `Review ${subject.toLowerCase()} terminology and key examples before your next study session.`,
    'Focus on the relationships between the main concepts and the supporting definitions.'
  ];

  return {
    summary,
    concepts: concepts.length > 0 ? concepts : [
      { name: `${subject} Foundations`, desc: `Core principles and foundational ideas for ${subject}.` }
    ],
    definitions: definitions.length > 0 ? definitions : [
      { term: 'Key Principle', def: `A central idea that explains how ${subject} works.` }
    ],
    notes
  };
}

export function buildQuizQuestionsFromGuide(subject: string, concepts: Array<{ name: string; desc: string }>, definitions: Array<{ term: string; def: string }>) {
  return [
    {
      id: 1,
      type: 'multiple_choice' as const,
      question: `Which idea best describes the core principle of ${subject}?`,
      options: [
        concepts[0]?.desc || 'Understanding the topic structure',
        'Ignoring examples',
        'Memorizing without context',
        'Skipping review'
      ],
      correct: 0,
      explanation: `The core idea is to understand the main concept behind ${subject}.`
    },
    {
      id: 2,
      type: 'true_false' as const,
      question: 'Reviewing definitions and concepts improves retention.',
      options: ['True', 'False'],
      correct: 0,
      explanation: 'Repeated review strengthens recall and understanding.'
    },
    {
      id: 3,
      type: 'identification' as const,
      question: `What term describes the main idea behind ${concepts[0]?.name || subject}?`,
      correct: concepts[0]?.name || 'Core concept',
      explanation: 'This is the key concept that anchors the topic.'
    },
    {
      id: 4,
      type: 'matching' as const,
      question: 'Match the study habit to the benefit.',
      pairs: [
        { left: 'Active recall', right: 'Strengthens memory retrieval' },
        { left: 'Spaced review', right: 'Improves long-term retention' }
      ],
      correct: 'matched' as const,
      explanation: 'Good study habits reinforce understanding over time.'
    }
  ];
}
