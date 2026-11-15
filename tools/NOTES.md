# Test-01 Generation Progress

## Status
- ✅ **Passage 1 COMPLETE** (Environment, Q1-13, committed: 56ea348)
  - 658 words, 6 paragraphs (A-F)
  - 13 vocabulary words used
  - TFNG: 3T, 2F, 1NG ✓
  - Groups: trueFalseNotGiven (Q1-6), sentenceCompletion (Q7-10), shortAnswer (Q11-13)
  
- ⏳ **Passage 2 IN PROGRESS** (Technology, Q14-26, 13 questions)
  - Blueprint: 750-850 words, 6-7 paragraphs
  - Q14-18: matchingInformation (5 questions)
  - Q19-23: summaryCompletion (5 questions, needs summaryTitle + text with [[n]] markers)
  - Q24-26: multipleChoice (3 questions, balance letter distribution)
  
- ⏳ **Passage 3 TODO** (Education/Psychology, Q27-40, 14 questions)
  - Blueprint: 800-900 words, 6-7 paragraphs (hardest/most abstract)
  - Q27-31: matchingHeadings (5 questions, need items+2 or items+3 headings)
  - Q32-36: trueFalseNotGiven (5 questions)
  - Q37-40: sentenceCompletion (4 questions)

## Validation Requirements (DO NOT WEAKEN)
- Word count: 650-950 per passage
- Vocabulary: min 6 words from data/vocabulary.json per passage
- TFNG: at least 1 NOT GIVEN per group
- MC: no letter >50% usage across test
- All evidence.quote must exist verbatim in named paragraph
- Word limits must be respected (answers found in passage)

## MC Letter Tracking (for P2 & P3)
- Passage 1: no MC questions
- Passage 2 (Q24-26): need 3 MC - spread across B,C,D (avoid A for variety)
- Passage 3: no MC in blueprint
- **Total test MC so far: 0/40 questions**
- Distribution target: each letter A,B,C,D ≤50% of MC questions

## Next Steps for Passage 2
1. Write 750+ word passage on Technology topic (ubiquitous, algorithm, automation, interface, innovation, encryption from vocab)
2. Create 6-7 paragraphs labeled A-G
3. Generate Q14-18 (matchingInformation) - statements that match to paragraph letters
4. Generate Q19-23 (summaryCompletion) - create summary text with [[19]][[20]][[21]][[22]][[23]] markers
5. Generate Q24-26 (multipleChoice) - use letters B, C, D for answers
6. Validate: `node tools/validate-reading.mjs data/reading-tests.json`
7. Commit when passage validates (except "need 3 passages" error)

## Generator Usage
- Edit `tools/generate-test-01.mjs` to add passage 2 content
- Run: `node tools/generate-test-01.mjs > data/reading-tests.json`
- The script appends to test01.passages array

## Example summaryCompletion format
```javascript
{
  type: 'summaryCompletion',
  range: [19, 23],
  instructions: 'Complete the summary below. Choose NO MORE THAN TWO WORDS from the passage for each answer.',
  wordLimit: 'NO MORE THAN TWO WORDS',
  summaryTitle: 'Digital Innovation in Modern Society',
  text: 'Technology has become [[19]] in daily life. Companies use [[20]] to analyze user behavior. Concerns about [[21]] have increased as systems collect personal data. New [[22]] provides protection, while [[23]] continues to drive sector growth.',
  items: [
    { number: 19, id: 't1-q19', answers: ['ubiquitous'], evidence: {...}, explanation: '...' },
    // ... etc
  ]
}
```

## Files
- `tools/generate-test-01.mjs` - generator script
- `tools/validate-reading.mjs` - validator (can take file path arg)
- `data/reading-tests.json` - output (gitignored until complete)
- `data/vocabulary.json` - source for vocab words (read-only)
