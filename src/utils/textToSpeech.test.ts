import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanMarkdownInlineForSpeech,
  splitIntoSpeechChunks,
  extractReadableSegmentsFromMarkdown,
  normalizeSpeechSpeed,
} from './textToSpeech';

describe('textToSpeech pure extraction & chunking', () => {
  it('cleans markdown formatting and URLs for natural speech output', () => {
    const cleaned = cleanMarkdownInlineForSpeech(
      'Always keep **3 to 6 months** of expenses in a `liquid fund` — learn more at [CoinEdu Guide](https://coinedu.in/guide) https://example.com/raw'
    );
    assert.equal(
      cleaned,
      'Always keep 3 to 6 months of expenses in a liquid fund — learn more at CoinEdu Guide'
    );
  });

  it('splits long lessons into bounded chunks without losing words', () => {
    const longParagraph =
      'Compounding allows your returns to generate their own returns over long periods of time. ' +
      'When you start investing early with consistent monthly contributions, even modest amounts can grow meaningfully across decades, ' +
      'provided you stay disciplined through market volatility and avoid high-fee products or panic selling during temporary downturns.';

    const chunks = splitIntoSpeechChunks(longParagraph, 120);
    assert.ok(chunks.length >= 3, 'Expected paragraph to split into at least 3 chunks');
    for (const chunk of chunks) {
      assert.ok(chunk.length <= 120, `Chunk exceeded safe bound: ${chunk.length}`);
    }
    assert.ok(chunks.join(' ').includes('Compounding allows'));
    assert.ok(chunks.join(' ').includes('temporary downturns.'));
  });

  it('extracts headings, lists, paragraphs, and tables in reading order while skipping rules', () => {
    const md = [
      '# Budgeting Basics',
      '',
      '---',
      '',
      'Track your **monthly income** first.',
      '',
      '- Needs: 50%',
      '- Wants: 30%',
      '- Savings: 20%',
      '',
      '| Category | Target |',
      '| --- | --- |',
      '| Emergency Fund | 6 months |',
    ].join('\n');

    const segments = extractReadableSegmentsFromMarkdown(md, 'Lesson 1', 'Review weekly.');
    assert.equal(segments[0].text, 'Lesson 1');
    assert.equal(segments[0].kind, 'heading');
    assert.equal(segments[1].text, 'Budgeting Basics');
    assert.equal(segments[1].kind, 'heading');
    assert.ok(segments.some((s) => s.text.includes('Track your monthly income first.')));
    assert.ok(segments.some((s) => s.text === 'Needs: 50%' && s.kind === 'list-item'));
    assert.ok(segments.some((s) => s.text.includes('Category: Emergency Fund, Target: 6 months')));
    assert.ok(segments[segments.length - 1].text.includes('Practical study note: Review weekly.'));
  });

  it('normalizes speech speed strictly to supported options', () => {
    assert.equal(normalizeSpeechSpeed(0.75), 0.75);
    assert.equal(normalizeSpeechSpeed(1.25), 1.25);
    assert.equal(normalizeSpeechSpeed(1.5), 1.5);
    assert.equal(normalizeSpeechSpeed(3.0), 1);
    assert.equal(normalizeSpeechSpeed('invalid'), 1);
  });
});
