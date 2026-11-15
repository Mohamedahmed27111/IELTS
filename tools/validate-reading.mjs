#!/usr/bin/env node
/**
 * IELTS Reading Test Validator
 * Validates data/reading-tests.json against the schema
 */

import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(__dirname, '..');

let exitCode = 0;
const errors = [];
const warnings = [];
const info = [];

function error(message) {
  errors.push(message);
  exitCode = 1;
}

function warn(message) {
  warnings.push(message);
}

function log(message) {
  info.push(message);
}

function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function normalizeAnswer(text) {
  return String(text || '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.,!?;:]+$/g, '');
}

function validateWordLimit(answer, limit) {
  const words = countWords(answer);
  if (limit === 'ONE WORD ONLY') return words === 1;
  const match = limit.match(/^NO MORE THAN (\w+) WORDS?$/i);
  if (!match) return false;
  const maxWords = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4 }[match[1].toUpperCase()];
  return words <= maxWords;
}

try {
  // Load test data
  const testsPath = process.argv[2] || join(projectRoot, 'data', 'reading-tests.json');
  const tests = JSON.parse(readFileSync(testsPath, 'utf-8'));

  // Load vocabulary for cross-checking
  const vocabPath = join(projectRoot, 'data', 'vocabulary.json');
  const vocabulary = JSON.parse(readFileSync(vocabPath, 'utf-8'));
  const vocabWords = new Set(vocabulary.map(v => v.word.toLowerCase()));

  // Validate structure
  if (!Array.isArray(tests)) {
    error('Root must be an array');
    throw new Error('Invalid structure');
  }

  const testIds = new Set();
  const questionIds = new Set();
  const passageIds = new Set();

  tests.forEach((test, testIndex) => {
    const testPrefix = `Test ${testIndex + 1}`;

    // Test schema
    if (!test.id || typeof test.id !== 'string') error(`${testPrefix}: missing or invalid id`);
    if (testIds.has(test.id)) error(`${testPrefix}: duplicate test id "${test.id}"`);
    testIds.add(test.id);

    if (!test.title || typeof test.title !== 'string') error(`${testPrefix}: missing title`);
    if (!test.passages || !Array.isArray(test.passages) || test.passages.length !== 3) {
      error(`${testPrefix}: must have exactly 3 passages`);
    }
    if (typeof test.timeLimitMinutes !== 'number' || test.timeLimitMinutes <= 0) {
      error(`${testPrefix}: invalid timeLimitMinutes`);
    }

    // Validate passages
    let globalQuestionNum = 1;
    const tfngCounts = { TRUE: 0, FALSE: 0, 'NOT GIVEN': 0 };
    const mcLetterCounts = { A: 0, B: 0, C: 0, D: 0 };
    let totalMC = 0;

    test.passages?.forEach((passage, pIndex) => {
      const pPrefix = `${testPrefix} Passage ${pIndex + 1}`;

      // Passage schema
      if (!passage.id || typeof passage.id !== 'string') error(`${pPrefix}: missing id`);
      if (passageIds.has(passage.id)) error(`${pPrefix}: duplicate passage id "${passage.id}"`);
      passageIds.add(passage.id);

      if (!passage.title || typeof passage.title !== 'string') error(`${pPrefix}: missing title`);
      if (!passage.topic || typeof passage.topic !== 'string') error(`${pPrefix}: missing topic`);
      if (!['intermediate', 'advanced'].includes(passage.difficulty)) {
        error(`${pPrefix}: difficulty must be "intermediate" or "advanced"`);
      }
      if (!passage.intro || typeof passage.intro !== 'string') error(`${pPrefix}: missing intro`);

      // Validate paragraphs
      if (!Array.isArray(passage.paragraphs) || passage.paragraphs.length === 0) {
        error(`${pPrefix}: must have paragraphs array`);
      } else {
        const expectedLabels = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
        passage.paragraphs.forEach((para, paraIndex) => {
          if (para.label !== expectedLabels[paraIndex]) {
            error(`${pPrefix} para ${paraIndex}: label must be "${expectedLabels[paraIndex]}", got "${para.label}"`);
          }
          if (typeof para.text !== 'string' || para.text.trim().length === 0) {
            error(`${pPrefix} para ${para.label}: empty text`);
          }
        });

        // Word count
        const fullText = passage.paragraphs.map(p => p.text).join(' ');
        const wordCount = countWords(fullText);
        log(`${pPrefix}: ${wordCount} words`);
        if (wordCount < 650 || wordCount > 950) {
          error(`${pPrefix}: word count ${wordCount} outside 650–950`);
        }

        // Vocabulary usage
        const passageWordsLower = fullText.toLowerCase().match(/\b\w+(?:[-']\w+)*\b/g) || [];
        const vocabUsed = new Set();
        passageWordsLower.forEach(word => {
          if (vocabWords.has(word)) vocabUsed.add(word);
        });
        log(`${pPrefix}: uses ${vocabUsed.size} vocabulary words`);
        if (vocabUsed.size < 6) {
          error(`${pPrefix}: uses only ${vocabUsed.size} vocabulary words (minimum 6)`);
        }
      }

      // Validate groups
      if (!Array.isArray(passage.groups) || passage.groups.length === 0) {
        error(`${pPrefix}: must have groups array`);
      } else {
        passage.groups.forEach((group, gIndex) => {
          const gPrefix = `${pPrefix} Group ${gIndex + 1}`;

          if (!group.type || typeof group.type !== 'string') error(`${gPrefix}: missing type`);
          if (!Array.isArray(group.range) || group.range.length !== 2) {
            error(`${gPrefix}: range must be [start, end]`);
          } else {
            const [start, end] = group.range;
            if (start !== globalQuestionNum) {
              error(`${gPrefix}: range starts at ${start}, expected ${globalQuestionNum}`);
            }
            if (end < start) error(`${gPrefix}: range end ${end} < start ${start}`);
          }

          if (!group.instructions || typeof group.instructions !== 'string') {
            error(`${gPrefix}: missing instructions`);
          }
          if (!Array.isArray(group.items) || group.items.length === 0) {
            error(`${gPrefix}: must have items array`);
          } else {
            const expectedCount = group.range ? group.range[1] - group.range[0] + 1 : 0;
            if (group.items.length !== expectedCount) {
              error(`${gPrefix}: has ${group.items.length} items, range says ${expectedCount}`);
            }
          }

          // Type-specific validation
          const fullText = passage.paragraphs?.map(p => p.text).join('\n') || '';
          const paraLabels = new Set(passage.paragraphs?.map(p => p.label) || []);

          group.items?.forEach((item, itemIndex) => {
            const iPrefix = `${gPrefix} Item ${itemIndex + 1}`;
            const qNum = group.range ? group.range[0] + itemIndex : 0;

            if (typeof item.number !== 'number' || item.number !== qNum) {
              error(`${iPrefix}: number should be ${qNum}, got ${item.number}`);
            }
            if (!item.id || typeof item.id !== 'string') error(`${iPrefix}: missing id`);
            if (questionIds.has(item.id)) error(`${iPrefix}: duplicate id "${item.id}"`);
            questionIds.add(item.id);

            switch (group.type) {
              case 'trueFalseNotGiven':
                if (typeof item.statement !== 'string') error(`${iPrefix}: missing statement`);
                if (!['TRUE', 'FALSE', 'NOT GIVEN'].includes(item.answer)) {
                  error(`${iPrefix}: answer must be TRUE/FALSE/NOT GIVEN`);
                }
                tfngCounts[item.answer] = (tfngCounts[item.answer] || 0) + 1;

                if (item.answer === 'NOT GIVEN') {
                  if (item.evidence !== null) error(`${iPrefix}: NOT GIVEN must have evidence=null`);
                  if (!item.ngNote || typeof item.ngNote !== 'string') {
                    error(`${iPrefix}: NOT GIVEN must have ngNote`);
                  }
                } else {
                  if (!item.evidence || typeof item.evidence.paragraph !== 'string') {
                    error(`${iPrefix}: missing evidence.paragraph`);
                  } else if (!paraLabels.has(item.evidence.paragraph)) {
                    error(`${iPrefix}: evidence.paragraph "${item.evidence.paragraph}" doesn't exist`);
                  }
                  if (typeof item.evidence.quote !== 'string' || item.evidence.quote.trim() === '') {
                    error(`${iPrefix}: missing evidence.quote`);
                  } else {
                    const para = passage.paragraphs?.find(p => p.label === item.evidence.paragraph);
                    if (para && !para.text.includes(item.evidence.quote)) {
                      error(`${iPrefix}: evidence.quote not found in paragraph ${item.evidence.paragraph}`);
                    }
                  }
                  if (!item.explanation || typeof item.explanation !== 'string') {
                    error(`${iPrefix}: missing explanation`);
                  }
                }
                break;

              case 'matchingHeadings':
                if (!group.headings || !Array.isArray(group.headings)) {
                  error(`${gPrefix}: must have headings array`);
                } else {
                  const requiredExtra = group.items.length + 2;
                  if (group.headings.length < requiredExtra || group.headings.length > group.items.length + 3) {
                    error(`${gPrefix}: headings should be items+2 or items+3 (got ${group.headings.length})`);
                  }
                  const headingIds = new Set();
                  group.headings.forEach((h, hIdx) => {
                    if (!h.id || !h.text) error(`${gPrefix} heading ${hIdx + 1}: missing id or text`);
                    if (headingIds.has(h.id)) error(`${gPrefix}: duplicate heading id "${h.id}"`);
                    headingIds.add(h.id);
                  });

                  if (typeof item.paragraph !== 'string') error(`${iPrefix}: missing paragraph`);
                  if (!paraLabels.has(item.paragraph)) error(`${iPrefix}: paragraph "${item.paragraph}" doesn't exist`);
                  if (!item.answer || typeof item.answer !== 'string') error(`${iPrefix}: missing answer`);
                  if (!group.headings.find(h => h.id === item.answer)) {
                    error(`${iPrefix}: answer "${item.answer}" not in headings`);
                  }
                  // Check uniqueness
                  const usedAnswers = group.items.filter((it, idx) => idx < itemIndex && it.answer === item.answer);
                  if (usedAnswers.length > 0) error(`${iPrefix}: heading "${item.answer}" used multiple times`);
                }
                if (item.evidence || item.explanation) {
                  if (!item.evidence || !item.evidence.paragraph || !item.evidence.quote) {
                    error(`${iPrefix}: has explanation but incomplete evidence`);
                  }
                  if (!item.explanation) error(`${iPrefix}: has evidence but no explanation`);
                }
                break;

              case 'matchingInformation':
                if (typeof item.statement !== 'string') error(`${iPrefix}: missing statement`);
                if (typeof item.answer !== 'string') error(`${iPrefix}: missing answer (paragraph letter)`);
                if (!paraLabels.has(item.answer)) error(`${iPrefix}: answer "${item.answer}" not a valid paragraph`);
                if (!item.evidence || !item.evidence.paragraph || !item.evidence.quote) {
                  error(`${iPrefix}: missing evidence`);
                } else {
                  const para = passage.paragraphs?.find(p => p.label === item.evidence.paragraph);
                  if (para && !para.text.includes(item.evidence.quote)) {
                    error(`${iPrefix}: evidence.quote not found in paragraph`);
                  }
                }
                if (!item.explanation) error(`${iPrefix}: missing explanation`);
                break;

              case 'sentenceCompletion':
              case 'summaryCompletion':
                if (!group.wordLimit || typeof group.wordLimit !== 'string') {
                  error(`${gPrefix}: missing wordLimit`);
                }
                if (group.type === 'summaryCompletion' && !group.summaryTitle) {
                  error(`${gPrefix}: missing summaryTitle`);
                }
                if (group.type === 'summaryCompletion' && (!group.text || !group.text.includes(`[[${qNum}]]`))) {
                  warn(`${gPrefix}: summary text might be missing marker [[${qNum}]]`);
                }

                if (!Array.isArray(item.answers) || item.answers.length === 0) {
                  error(`${iPrefix}: must have answers array`);
                } else {
                  item.answers.forEach((ans, ansIdx) => {
                    if (typeof ans !== 'string' || ans.trim() === '') {
                      error(`${iPrefix} answer ${ansIdx + 1}: empty`);
                    } else {
                      if (!validateWordLimit(ans, group.wordLimit)) {
                        error(`${iPrefix} answer ${ansIdx + 1}: "${ans}" exceeds ${group.wordLimit}`);
                      }
                      const normalized = normalizeAnswer(ans);
                      if (!fullText.toLowerCase().includes(normalized)) {
                        error(`${iPrefix} answer ${ansIdx + 1}: "${ans}" not found in passage`);
                      }
                    }
                  });
                }
                if (group.type === 'sentenceCompletion' && (!item.sentence || !item.sentence.includes('____'))) {
                  error(`${iPrefix}: sentence must contain ____`);
                }
                if (!item.evidence || !item.evidence.paragraph || !item.evidence.quote) {
                  error(`${iPrefix}: missing evidence`);
                } else {
                  const para = passage.paragraphs?.find(p => p.label === item.evidence.paragraph);
                  if (para && !para.text.includes(item.evidence.quote)) {
                    error(`${iPrefix}: evidence.quote not found in paragraph`);
                  }
                }
                if (!item.explanation) error(`${iPrefix}: missing explanation`);
                break;

              case 'multipleChoice':
                if (typeof item.question !== 'string') error(`${iPrefix}: missing question`);
                if (!item.options || typeof item.options !== 'object') {
                  error(`${iPrefix}: missing options object`);
                } else {
                  ['A', 'B', 'C', 'D'].forEach(letter => {
                    if (typeof item.options[letter] !== 'string' || item.options[letter].trim() === '') {
                      error(`${iPrefix}: missing option ${letter}`);
                    }
                  });
                }
                if (!['A', 'B', 'C', 'D'].includes(item.answer)) {
                  error(`${iPrefix}: answer must be A, B, C, or D`);
                }
                mcLetterCounts[item.answer] = (mcLetterCounts[item.answer] || 0) + 1;
                totalMC++;
                if (!item.evidence || !item.evidence.paragraph || !item.evidence.quote) {
                  error(`${iPrefix}: missing evidence`);
                } else {
                  const para = passage.paragraphs?.find(p => p.label === item.evidence.paragraph);
                  if (para && !para.text.includes(item.evidence.quote)) {
                    error(`${iPrefix}: evidence.quote not found in paragraph`);
                  }
                }
                if (!item.explanation) error(`${iPrefix}: missing explanation`);
                break;

              case 'shortAnswer':
                if (!group.wordLimit || typeof group.wordLimit !== 'string') {
                  error(`${gPrefix}: missing wordLimit`);
                }
                if (typeof item.question !== 'string') error(`${iPrefix}: missing question`);
                if (!Array.isArray(item.answers) || item.answers.length === 0) {
                  error(`${iPrefix}: must have answers array`);
                } else {
                  item.answers.forEach((ans, ansIdx) => {
                    if (typeof ans !== 'string' || ans.trim() === '') {
                      error(`${iPrefix} answer ${ansIdx + 1}: empty`);
                    } else {
                      if (!validateWordLimit(ans, group.wordLimit)) {
                        error(`${iPrefix} answer ${ansIdx + 1}: "${ans}" exceeds ${group.wordLimit}`);
                      }
                      const normalized = normalizeAnswer(ans);
                      if (!fullText.toLowerCase().includes(normalized)) {
                        error(`${iPrefix} answer ${ansIdx + 1}: "${ans}" not found in passage`);
                      }
                    }
                  });
                }
                if (!item.evidence || !item.evidence.paragraph || !item.evidence.quote) {
                  error(`${iPrefix}: missing evidence`);
                } else {
                  const para = passage.paragraphs?.find(p => p.label === item.evidence.paragraph);
                  if (para && !para.text.includes(item.evidence.quote)) {
                    error(`${iPrefix}: evidence.quote not found in paragraph`);
                  }
                }
                if (!item.explanation) error(`${iPrefix}: missing explanation`);
                break;

              default:
                error(`${gPrefix}: unknown type "${group.type}"`);
            }
          });

          globalQuestionNum += group.items?.length || 0;
        });
      }
    });

    // Check question numbering
    if (globalQuestionNum - 1 !== 40) {
      error(`${testPrefix}: has ${globalQuestionNum - 1} questions, expected 40`);
    }

    // TFNG distribution
    log(`${testPrefix} TFNG counts: TRUE=${tfngCounts.TRUE}, FALSE=${tfngCounts.FALSE}, NOT GIVEN=${tfngCounts['NOT GIVEN']}`);
    if (tfngCounts.TRUE + tfngCounts.FALSE + tfngCounts['NOT GIVEN'] > 0) {
      if (tfngCounts['NOT GIVEN'] === 0) {
        error(`${testPrefix}: TFNG groups must have at least one NOT GIVEN`);
      }
    }

    // MC letter distribution
    if (totalMC > 0) {
      log(`${testPrefix} MC letter distribution: A=${mcLetterCounts.A}, B=${mcLetterCounts.B}, C=${mcLetterCounts.C}, D=${mcLetterCounts.D}`);
      Object.entries(mcLetterCounts).forEach(([letter, count]) => {
        const percentage = (count / totalMC) * 100;
        if (percentage > 50) {
          error(`${testPrefix}: MC letter ${letter} used ${percentage.toFixed(0)}% of the time (max 50%)`);
        }
      });
    }
  });

  // Report
  console.log('\n=== IELTS Reading Test Validation ===\n');
  if (info.length > 0) {
    console.log('INFO:');
    info.forEach(msg => console.log(`  ${msg}`));
    console.log('');
  }
  if (warnings.length > 0) {
    console.log('WARNINGS:');
    warnings.forEach(msg => console.log(`  ⚠ ${msg}`));
    console.log('');
  }
  if (errors.length > 0) {
    console.log('ERRORS:');
    errors.forEach(msg => console.log(`  ✖ ${msg}`));
    console.log('');
  }

  if (exitCode === 0) {
    console.log('✓ Validation passed\n');
  } else {
    console.log(`✖ Validation failed with ${errors.length} error(s)\n`);
  }

} catch (err) {
  console.error('FATAL ERROR:', err.message);
  exitCode = 1;
}

process.exit(exitCode);
