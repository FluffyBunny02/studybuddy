function normalizeText(text) {
  return text
    .replace(/\s+/g, ' ')
    .replace(/([.,;:!?])(?=\S)/g, '$1 ')
    .trim();
}

function extractSentences(text) {
  return normalizeText(text)
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

function buildConceptsFromSentences(sentences) {
  const concepts = new Map();
  const topicPattern = /([A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+)*)/g;

  sentences.forEach((sentence) => {
    const matchedTerms = sentence.match(topicPattern) ?? [];
    const candidateTerms = matchedTerms.filter((term) => term.length > 3);

    if (candidateTerms.length > 0) {
      const mainTerm = candidateTerms[0];
      concepts.set(mainTerm, sentence);
    }
  });

  return Array.from(concepts.entries())
    .slice(0, 4)
    .map(([name, desc]) => ({ name, desc }));
}

function buildDefinitionsFromSentences(sentences) {
  const definitions = [];
  const terms = [];

  sentences.forEach((sentence) => {
    const acronymMatch = sentence.match(/\b([A-Z]{2,})\b/);
    if (acronymMatch) {
      terms.push({ term: acronymMatch[1], def: sentence });
    }

    const phraseMatch = sentence.match(/\b([A-Za-z]+(?:\s+[A-Za-z]+){0,2})\s+is\s+the\s+process/i);
    if (phraseMatch) {
      terms.push({ term: phraseMatch[1], def: sentence });
    }

    const splitParts = sentence.split(/,|;|:/).map((segment) => segment.trim()).filter(Boolean);
    splitParts.forEach((segment) => {
      if (segment.length < 4 || segment.length > 60) return;
      const label = segment.split(' ').slice(0, 3).join(' ').replace(/[.]+$/, '');
      if (label && /^[A-Za-z]+$/.test(label)) {
        terms.push({ term: label, def: sentence });
      }
    });
  });

  terms.forEach((entry) => {
    if (!definitions.some((definition) => definition.term === entry.term)) {
      definitions.push({ term: entry.term, def: entry.def });
    }
    if (definitions.length >= 4) {
      return;
    }
  });

  return definitions.slice(0, 4);
}

function buildStudyGuideFromText(name, subject, text) {
  const sentences = extractSentences(text || `${name} ${subject} study material`);
  const concepts = buildConceptsFromSentences(sentences);
  const definitions = buildDefinitionsFromSentences(sentences);

  const summary = [
    `### Summary of ${name}`,
    `This document focuses on core ideas in **${subject}** and organizes the material into practical study points.`,
    ...sentences.slice(0, 3).map((sentence) => `- ${sentence}`)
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

function buildQuizQuestionsFromGuide(subject, concepts, definitions) {
  return [
    {
      id: 1,
      type: 'multiple_choice',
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
      type: 'true_false',
      question: 'Reviewing definitions and concepts improves retention.',
      options: ['True', 'False'],
      correct: 0,
      explanation: 'Repeated review strengthens recall and understanding.'
    },
    {
      id: 3,
      type: 'identification',
      question: `What term describes the main idea behind ${concepts[0]?.name || subject}?`,
      correct: concepts[0]?.name || 'Core concept',
      explanation: 'This is the key concept that anchors the topic.'
    },
    {
      id: 4,
      type: 'matching',
      question: 'Match the study habit to the benefit.',
      pairs: [
        { left: 'Active recall', right: 'Strengthens memory retrieval' },
        { left: 'Spaced review', right: 'Improves long-term retention' }
      ],
      correct: 'matched',
      explanation: 'Good study habits reinforce understanding over time.'
    }
  ];
}

module.exports = {
  buildStudyGuideFromText,
  buildQuizQuestionsFromGuide
};
