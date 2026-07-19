const test = require('node:test');
const assert = require('node:assert/strict');
const { buildStudyGuideFromText } = require('./ai-processing.js');

test('buildStudyGuideFromText creates structured concepts and definitions from raw content', () => {
  const content = [
    'Photosynthesis is the process plants use to convert light into energy.',
    'Cellular respiration releases energy from glucose in mitochondria.',
    'ATP stores energy for cellular work.'
  ].join('\n');

  const guide = buildStudyGuideFromText('Biology Notes', 'Biology', content);

  assert.ok(guide.summary.includes('Photosynthesis'));
  assert.ok(guide.concepts.some((concept) => concept.name.includes('Photosynthesis')));
  assert.ok(guide.definitions.some((definition) => definition.term === 'ATP'));
  assert.ok(guide.notes.length > 0);
});
