#!/usr/bin/env node
/**
 * Generator for test-01 pilot data (builds incrementally)
 * Usage: node tools/generate-test-01.mjs [1|2|3|all]
 * Default: all passages
 */

const mode = process.argv[2] || 'all';

const test01 = {
  id: 'test-01',
  title: 'Academic Reading Test 1',
  timeLimitMinutes: 60,
  passages: []
};

// Passage 1: Environment (easier, 700-800 words, 5-6 paragraphs)
test01.passages.push({
  id: 't1-p1',
  title: 'Coastal Erosion and Adaptation Strategies',
  topic: 'Environment',
  difficulty: 'intermediate',
  intro: 'You should spend about 20 minutes on Questions 1–13, which are based on Reading Passage 1.',
  paragraphs: [
    {
      label: 'A',
      text: 'Coastal erosion has accelerated dramatically over recent decades, threatening communities across the globe. Rising sea levels, increasingly severe storms, and altered wave patterns are reshaping shorelines at unprecedented rates. Low-lying islands face particular vulnerability, with some nations confronting the prospect of losing habitable land within this century. Urban coastal areas witness property damage worth billions annually, while agricultural zones lose fertile soil as saltwater intrudes into groundwater systems. The economic and social costs continue mounting as governments struggle to protect vulnerable populations.'
    },
    {
      label: 'B',
      text: 'Traditional engineering approaches have dominated coastal protection for generations. Concrete seawalls, stone barriers and artificial beaches provide immediate defensive structures against wave action. These solutions appeal to decision-makers because their effects appear quickly and can be measured directly. However, such interventions often prove expensive to maintain and may accelerate erosion elsewhere along the coast by disrupting natural sediment movement. Furthermore, rigid structures withstand storm forces poorly compared with flexible natural systems. Evidence from multiple continents demonstrates that hard infrastructure alone cannot guarantee long-term security against rising seas and intensifying weather events.'
    },
    {
      label: 'C',
      text: 'Nature-based solutions offer sustainable alternatives that work with environmental processes rather than against them. Restoring wetlands creates natural buffers that absorb wave energy while providing habitat for biodiversity. Mangrove forests demonstrate remarkable capacity to mitigate storm surge effects, reducing wave heights substantially before they reach populated areas. Sand dunes, when properly managed and protected from human activity, regenerate naturally and adapt dynamically to changing conditions. Beach vegetation helps stabilize sediments while reducing wind-driven sand transport. These approaches typically cost less over extended periods while delivering multiple co-benefits for ecosystems and local communities. Research indicates that combining natural features with selective engineering interventions produces the most resilient outcomes.'
    },
    {
      label: 'D',
      text: 'Successful adaptation requires integrating various strategies rather than relying exclusively on single methods. Singapore combines engineered defences with green infrastructure, creating resilient hybrid systems that balance protection with environmental sustainability. The city-state has pioneered techniques for incorporating mangrove restoration alongside conventional seawalls, demonstrating that seemingly contradictory approaches can complement each other effectively. The Netherlands implements spatial planning that accommodates periodic flooding in designated zones, protecting critical urban and industrial centres while allowing water to occupy less valuable land temporarily. This pragmatic acceptance of occasional inundation marks a significant shift from absolute flood prevention policies that dominated twentieth-century thinking. Australia encourages managed retreat in the most exposed locations, relocating infrastructure landward before damage occurs rather than attempting to defend every metre of coastline indefinitely. These forward-looking policies acknowledge that some coastal areas may become uninhabitable regardless of defensive measures.'
    },
    {
      label: 'E',
      text: 'Community participation proves essential for effective coastal management. Local knowledge identifies subtle environmental changes that scientific instruments might overlook initially. Residents observe daily variations in tide patterns, sediment deposits, and vegetation health that provide early warnings of accelerating erosion. Involving residents in planning decisions increases acceptance of potentially difficult measures such as relocation programmes. Educational initiatives help populations understand long-term risks and the rationale behind chosen strategies. Without broad social support, even technically sound proposals may fail to achieve their intended goals. Successful programmes demonstrate that partnerships between technical experts and affected communities yield more durable and equitable outcomes than top-down imposition of solutions.'
    },
    {
      label: 'F',
      text: 'Financing coastal adaptation presents ongoing challenges globally. Developed nations can mobilize substantial resources through taxation and borrowing, yet even wealthy countries face difficult trade-offs between coastal protection and other priorities such as healthcare and education. Developing nations often lack sufficient funds to implement comprehensive strategies, making them dependent on international assistance and climate finance mechanisms. Insurance markets struggle to price risks accurately in rapidly changing conditions, leaving many property owners without affordable coverage. Economic analyses increasingly emphasize the cost-effectiveness of proactive investment compared with reactive disaster response, yet political systems typically reward visible short-term actions over long-term resilience building. Innovative financing instruments, including green bonds and resilience funds, offer potential pathways for closing funding gaps and ensuring vulnerable communities receive necessary support. Collaboration between public and private sectors will prove crucial for scaling up adaptation efforts.'
    }
  ],
  groups: []
});

// P1 Groups
test01.passages[0].groups = [
  {
    type: 'trueFalseNotGiven',
    range: [1, 6],
    instructions: 'Do the following statements agree with the information in Reading Passage 1? Write TRUE if the statement agrees with the information, FALSE if the statement contradicts the information, or NOT GIVEN if there is no information on this.',
    items: [
      {
        number: 1,
        id: 't1-q01',
        statement: 'Some island nations may lose all habitable land before the year 2100',
        answer: 'TRUE',
        evidence: {
          paragraph: 'A',
          quote: 'some nations confronting the prospect of losing habitable land within this century'
        },
        explanation: 'Paragraph A states that some nations face losing habitable land within this century (before 2100).'
      },
      {
        number: 2,
        id: 't1-q02',
        statement: 'Concrete seawalls are more effective than natural systems during storms',
        answer: 'FALSE',
        evidence: {
          paragraph: 'B',
          quote: 'rigid structures withstand storm forces poorly compared with flexible natural systems'
        },
        explanation: 'Paragraph B explicitly states that rigid structures perform worse than natural systems in storms.'
      },
      {
        number: 3,
        id: 't1-q03',
        statement: 'Nature-based solutions typically require less financial investment over time',
        answer: 'TRUE',
        evidence: {
          paragraph: 'C',
          quote: 'typically cost less over extended periods'
        },
        explanation: 'Paragraph C confirms that nature-based approaches cost less in the long term.'
      },
      {
        number: 4,
        id: 't1-q04',
        statement: 'The Netherlands prevents all flooding within its borders',
        answer: 'FALSE',
        evidence: {
          paragraph: 'D',
          quote: 'spatial planning that accommodates periodic flooding in designated zones'
        },
        explanation: 'Paragraph D states the Netherlands allows flooding in certain areas, not preventing all flooding.'
      },
      {
        number: 5,
        id: 't1-q05',
        statement: 'Residents living near coasts can detect environmental changes earlier than scientific equipment',
        answer: 'TRUE',
        evidence: {
          paragraph: 'E',
          quote: 'Local knowledge identifies subtle environmental changes that scientific instruments might overlook initially'
        },
        explanation: 'Paragraph E indicates local knowledge can spot changes instruments might miss at first.'
      },
      {
        number: 6,
        id: 't1-q06',
        statement: 'International funding agencies require community participation in all coastal projects',
        answer: 'NOT GIVEN',
        evidence: null,
        ngNote: 'The passage discusses the value of community participation but does not mention international funding requirements.'
      }
    ]
  },
  {
    type: 'sentenceCompletion',
    range: [7, 10],
    instructions: 'Complete the sentences below. Choose NO MORE THAN TWO WORDS from the passage for each answer.',
    wordLimit: 'NO MORE THAN TWO WORDS',
    items: [
      {
        number: 7,
        id: 't1-q07',
        sentence: 'Traditional coastal defences can accelerate erosion by disrupting ____ along the shore.',
        answers: ['sediment movement', 'natural sediment'],
        evidence: {
          paragraph: 'B',
          quote: 'disrupting natural sediment movement'
        },
        explanation: 'Paragraph B explains that barriers interfere with sediment movement.'
      },
      {
        number: 8,
        id: 't1-q08',
        sentence: 'Mangrove forests significantly reduce ____ before waves reach populated areas.',
        answers: ['wave heights'],
        evidence: {
          paragraph: 'C',
          quote: 'reducing wave heights substantially'
        },
        explanation: 'Paragraph C describes how mangroves reduce wave heights.'
      },
      {
        number: 9,
        id: 't1-q09',
        sentence: "Singapore's coastal strategy combines engineered defences with ____.",
        answers: ['green infrastructure'],
        evidence: {
          paragraph: 'D',
          quote: 'combines engineered defences with green infrastructure'
        },
        explanation: "Paragraph D identifies Singapore's hybrid approach."
      },
      {
        number: 10,
        id: 't1-q10',
        sentence: 'Australia relocates infrastructure ____ before damage occurs.',
        answers: ['landward'],
        evidence: {
          paragraph: 'D',
          quote: 'relocating infrastructure landward before damage occurs'
        },
        explanation: 'Paragraph D explains Australia moves infrastructure inland proactively.'
      }
    ]
  },
  {
    type: 'shortAnswer',
    range: [11, 13],
    instructions: 'Answer the questions below. Choose NO MORE THAN THREE WORDS from the passage for each answer.',
    wordLimit: 'NO MORE THAN THREE WORDS',
    items: [
      {
        number: 11,
        id: 't1-q11',
        question: 'What type of features regenerate naturally when protected from human activity?',
        answers: ['sand dunes', 'dunes'],
        evidence: {
          paragraph: 'C',
          quote: 'Sand dunes, when properly managed and protected from human activity, regenerate naturally'
        },
        explanation: 'Paragraph C identifies sand dunes as naturally regenerating.'
      },
      {
        number: 12,
        id: 't1-q12',
        question: 'What do nature-based solutions provide in addition to coastal protection?',
        answers: ['habitat for biodiversity', 'habitat'],
        evidence: {
          paragraph: 'C',
          quote: 'while providing habitat for biodiversity'
        },
        explanation: 'Paragraph C mentions habitat provision as an additional benefit.'
      },
      {
        number: 13,
        id: 't1-q13',
        question: 'What increases acceptance of difficult measures like relocation programmes?',
        answers: ['involving residents', 'community participation'],
        evidence: {
          paragraph: 'E',
          quote: 'Involving residents in planning decisions increases acceptance'
        },
        explanation: 'Paragraph E links resident involvement to acceptance of measures.'
      }
    ]
  }
];

console.log(JSON.stringify([test01], null, 2));
