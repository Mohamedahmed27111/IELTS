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

// ─── PASSAGE 2: Technology (Q14-26) ─────────────────────────────────────────

const passage2 = {
  id: 't1-p2',
  title: 'The Algorithmic Society: Automation and Human Oversight',
  topic: 'Technology',
  difficulty: 'intermediate',
  intro: 'You should spend about 20 minutes on Questions 14–26, which are based on Reading Passage 2.',
  paragraphs: [
    {
      label: 'A',
      text: 'Automation and digital systems have become ubiquitous features of contemporary life, shaping everything from how goods are manufactured to how medical diagnoses are reached. The proliferation of connected devices, cloud computing, and machine learning has enabled organisations of every kind to streamline processes that once demanded substantial human labour. Banks now approve loan applications through automated systems within seconds; hospitals rely on imaging software to flag abnormalities in scans; logistics companies direct fleets of vehicles using real-time algorithmic routing. The pace of this transition is itself a defining feature of the current era, with capabilities emerging faster than regulatory or social frameworks can adapt.'
    },
    {
      label: 'B',
      text: 'The economic case for automation rests primarily on productivity gains and cost reduction. When repetitive, well-defined tasks are handed to machines, organisations achieve consistent output at lower expense. Automated production lines operate continuously without fatigue, illness, or the variability inherent in human performance. Data-processing algorithms handle volumes of information that would require thousands of human analysts. The resulting efficiency gains enable lower prices for consumers, higher profit margins for companies, and in principle the reallocation of human effort towards more creative and judgement-intensive work.'
    },
    {
      label: 'C',
      text: 'Critics, however, challenge the assumption that displaced workers will smoothly find new, better-paid roles. Historical transitions, such as the shift from agricultural to industrial labour, took generations and caused widespread hardship in the interim. The current wave of automation disproportionately affects workers in routine cognitive and manual roles, groups that may lack the resources or flexibility to acquire entirely different skill sets. Labour economists warn of a growing polarisation: high-skill, well-compensated roles at one extreme; low-paid, precarious service work at the other; and a hollowing-out of the middle. The timeline for adjustment may exceed the working careers of many affected individuals.'
    },
    {
      label: 'D',
      text: 'Beyond employment, the pervasive role of algorithms in daily decision-making raises questions about accountability and transparency. When a software system denies a loan application or flags an individual for additional security screening, understanding the basis for that decision can be genuinely difficult. Complex machine learning models function as what practitioners call "black boxes": they produce outputs without generating explanations comprehensible to non-specialists. This opacity sits uncomfortably alongside democratic values of due process and the right to understand consequential judgements. Regulators in several jurisdictions have begun requiring that automated decisions be explainable, though enforcement remains patchy.'
    },
    {
      label: 'E',
      text: 'Concerns about algorithmic bias compound these transparency issues. Training data reflects the historical patterns of human society, including its inequalities and prejudices. A recruitment algorithm trained on the hiring records of a firm that historically employed few women may learn to downgrade female candidates systematically, even if gender is not explicitly included as a variable. Face-recognition systems have demonstrated significantly lower accuracy for certain demographic groups, raising serious concerns about their use in law enforcement and border control contexts. Critics argue that deploying such systems without adequate safeguards effectively encodes existing social disparities into the architecture of digital infrastructure.'
    },
    {
      label: 'F',
      text: 'Proponents of automated systems counter that human judgement is itself prone to bias, inconsistency, and error. A well-designed algorithm, applied uniformly, may produce fairer outcomes than a process reliant on individual assessors whose decisions vary with mood, fatigue, and unconscious prejudice. The key, they argue, lies not in rejecting innovation but in developing robust methods for auditing algorithms, diversifying the data used to train them, and maintaining meaningful human oversight at critical decision points. This interface between human judgement and machine capability is likely to define debates about governance and accountability for years to come.'
    },
    {
      label: 'G',
      text: 'The challenge of governing automated systems ultimately reflects a broader tension in technological development: innovation tends to outpace institutional capacity. Legal and regulatory systems designed for earlier eras struggle to address entities and processes that did not exist when foundational rules were established. Achieving the benefits of automation while mitigating its risks requires sustained, interdisciplinary collaboration among engineers, policymakers, social scientists, and affected communities. No single discipline commands the full range of expertise needed. Progress will likely be incremental, contested, and uneven across different sectors and societies, but the alternative — allowing powerful systems to operate without adequate scrutiny — carries risks that most observers regard as unacceptable.'
    }
  ],
  groups: [
    {
      type: 'matchingInformation',
      range: [14, 18],
      instructions: 'The passage has seven paragraphs, A–G. Which paragraph contains the following information? Write the correct letter, A–G. You may use any letter more than once.',
      items: [
        {
          number: 14,
          id: 't1-q14',
          statement: 'a comparison between human decision-making and algorithmic decision-making',
          answer: 'F',
          evidence: {
            paragraph: 'F',
            quote: 'human judgement is itself prone to bias, inconsistency, and error'
          },
          explanation: 'Paragraph F directly compares human and algorithmic judgement.'
        },
        {
          number: 15,
          id: 't1-q15',
          statement: 'the difficulty of understanding how automated systems reach their conclusions',
          answer: 'D',
          evidence: {
            paragraph: 'D',
            quote: 'understanding the basis for that decision can be genuinely difficult'
          },
          explanation: 'Paragraph D discusses the opacity of algorithmic decisions.'
        },
        {
          number: 16,
          id: 't1-q16',
          statement: 'examples of automated systems used in sectors such as banking and healthcare',
          answer: 'A',
          evidence: {
            paragraph: 'A',
            quote: 'Banks now approve loan applications through automated systems'
          },
          explanation: 'Paragraph A lists banking, hospitals, and logistics as examples.'
        },
        {
          number: 17,
          id: 't1-q17',
          statement: 'a warning that the gap between high-paid and low-paid work may widen',
          answer: 'C',
          evidence: {
            paragraph: 'C',
            quote: 'growing polarisation: high-skill, well-compensated roles at one extreme; low-paid, precarious service work at the other'
          },
          explanation: 'Paragraph C describes labour market polarisation.'
        },
        {
          number: 18,
          id: 't1-q18',
          statement: 'the view that solving problems with automation requires expertise from many different fields',
          answer: 'G',
          evidence: {
            paragraph: 'G',
            quote: 'sustained, interdisciplinary collaboration among engineers, policymakers, social scientists, and affected communities'
          },
          explanation: 'Paragraph G calls for interdisciplinary collaboration.'
        }
      ]
    },
    {
      type: 'summaryCompletion',
      range: [19, 23],
      instructions: 'Complete the summary below. Choose NO MORE THAN TWO WORDS from the passage for each answer.',
      wordLimit: 'NO MORE THAN TWO WORDS',
      summaryTitle: 'Problems with Algorithmic Systems',
      text: 'Automated systems present several concerns beyond job displacement. Because machine learning models function as [[19]], their outputs are hard to explain. Regulators have called for decisions to be [[20]], but implementation is inconsistent. A further problem is [[21]]: systems trained on data reflecting past inequalities may reproduce those inequalities in new contexts. For instance, face-recognition tools show lower accuracy for particular [[22]], which raises concerns when such tools are used in [[23]] and similar applications.',
      items: [
        {
          number: 19,
          id: 't1-q19',
          answers: ['black boxes'],
          evidence: {
            paragraph: 'D',
            quote: 'function as what practitioners call "black boxes"'
          },
          explanation: 'Paragraph D uses the phrase "black boxes" for opaque models.'
        },
        {
          number: 20,
          id: 't1-q20',
          answers: ['explainable'],
          evidence: {
            paragraph: 'D',
            quote: 'requiring that automated decisions be explainable'
          },
          explanation: 'Paragraph D states regulators require explainability.'
        },
        {
          number: 21,
          id: 't1-q21',
          answers: ['algorithmic bias'],
          evidence: {
            paragraph: 'E',
            quote: 'Concerns about algorithmic bias'
          },
          explanation: 'Paragraph E introduces the concept of algorithmic bias.'
        },
        {
          number: 22,
          id: 't1-q22',
          answers: ['demographic groups'],
          evidence: {
            paragraph: 'E',
            quote: 'significantly lower accuracy for certain demographic groups'
          },
          explanation: 'Paragraph E notes reduced accuracy for demographic groups.'
        },
        {
          number: 23,
          id: 't1-q23',
          answers: ['law enforcement', 'border control'],
          evidence: {
            paragraph: 'E',
            quote: 'their use in law enforcement and border control contexts'
          },
          explanation: 'Paragraph E mentions law enforcement and border control as application contexts.'
        }
      ]
    },
    {
      type: 'multipleChoice',
      range: [24, 26],
      instructions: 'Choose the correct letter, A, B, C or D.',
      items: [
        {
          number: 24,
          id: 't1-q24',
          question: 'What do labour economists say about the effect of automation on the workforce?',
          options: {
            A: 'All workers will eventually find better-paid roles',
            B: 'Only manual workers face a risk of unemployment',
            C: 'Middle-income roles are increasingly disappearing',
            D: 'The transition will be completed within one generation'
          },
          answer: 'C',
          evidence: {
            paragraph: 'C',
            quote: 'hollowing-out of the middle'
          },
          explanation: 'Paragraph C describes a polarisation that squeezes out middle-income jobs.'
        },
        {
          number: 25,
          id: 't1-q25',
          question: 'According to the passage, one economic benefit of automation is that it allows',
          options: {
            A: 'organisations to consistently produce output at lower cost',
            B: 'governments to collect more tax revenue from businesses',
            C: 'workers to retire earlier with better pension arrangements',
            D: 'consumers to participate in designing products directly'
          },
          answer: 'A',
          evidence: {
            paragraph: 'B',
            quote: 'achieve consistent output at lower expense'
          },
          explanation: 'Paragraph B states that automation enables consistent output at lower expense.'
        },
        {
          number: 26,
          id: 't1-q26',
          question: 'The author implies that the main challenge in governing automated systems is that',
          options: {
            A: 'engineers refuse to cooperate with policymakers',
            B: 'technology develops more quickly than the rules meant to control it',
            C: 'automation has no proven economic benefits',
            D: 'public opposition prevents any regulation being passed'
          },
          answer: 'B',
          evidence: {
            paragraph: 'G',
            quote: 'innovation tends to outpace institutional capacity'
          },
          explanation: 'Paragraph G describes innovation outpacing regulatory and institutional capacity.'
        }
      ]
    }
  ]
};

test01.passages.push(passage2);

// ─── PASSAGE 3: Education/Psychology (Q27-40) ────────────────────────────────

const passage3 = {
  id: 't1-p3',
  title: 'The Paradox of Choice in Learning: Motivation, Autonomy, and Cognitive Load',
  topic: 'Education',
  difficulty: 'advanced',
  intro: 'You should spend about 20 minutes on Questions 27–40, which are based on Reading Passage 3.',
  paragraphs: [
    {
      label: 'A',
      text: 'The relationship between learner autonomy and academic achievement has long preoccupied educational researchers. Intuitively, granting students greater control over their learning pathways might seem unambiguously beneficial: individuals who choose their own topics, pace, and methods are presumed to invest more effort because the choices reflect their own preferences and goals. This reasoning has underpinned successive waves of educational reform, from the progressive movements of the early twentieth century to the personalised learning platforms that proliferate in contemporary digital education. Yet the empirical picture is considerably more complex than reformers typically acknowledge.'
    },
    {
      label: 'B',
      text: 'Cognitive science offers a partial explanation for why unrestricted choice does not reliably improve learning. Working memory — the mental workspace in which new information is processed — has finite capacity. When learners are simultaneously managing decisions about what to study, in what sequence, for how long, and by which methods, they consume cognitive resources that might otherwise support the actual acquisition of knowledge. This phenomenon, termed cognitive load, can paradoxically make freedom counterproductive. A student navigating a highly flexible curriculum may spend so much effort on its architecture that less attention remains for its content. Structured guidance, by pre-resolving these decisions, can liberate cognitive resources for deeper engagement with material itself.'
    },
    {
      label: 'C',
      text: 'Motivation theory complicates this picture further. Self-determination theory, one of the most influential frameworks in educational psychology, holds that intrinsic motivation — the drive to engage with an activity for its own reward rather than for external incentives — depends on three psychological needs: competence, relatedness, and autonomy. When learners feel genuinely capable, socially connected, and self-directed, they are more likely to pursue challenging goals and to persevere through difficulty. This framework suggests that autonomy is not merely pleasant but psychologically necessary for sustained engagement. The challenge is to provide autonomy in ways that support rather than overwhelm the learner.'
    },
    {
      label: 'D',
      text: 'The evidence from comparative studies of different instructional designs is genuinely mixed. Some investigations find that students given latitude to direct their own learning outperform those in conventional, teacher-led settings, particularly in measures of creativity, metacognitive awareness, and long-term retention. Others find the opposite pattern, especially among novice learners who lack the domain knowledge necessary to make productive choices. Experts, by contrast, often benefit from autonomy precisely because their existing knowledge provides a framework within which new choices can be made meaningfully. This interaction between prior knowledge and the value of choice appears to be one of the most robust findings in the field, though its implications for curriculum design are contested.'
    },
    {
      label: 'E',
      text: 'Educational institutions respond to these tensions in varied and sometimes contradictory ways. Some systems impose detailed prescriptions, specifying not only which subjects students must study but the precise sequence and time allocation. Such approaches prioritise consistency and facilitate standardised assessment, but risk producing disengaged learners who experience the curriculum as an external constraint rather than a personally meaningful undertaking. At the other extreme, fully elective systems allow students to construct idiosyncratic programmes of study aligned with individual interests. These may sustain motivation but can generate significant attainment gaps, particularly along socioeconomic lines, as students from less advantaged backgrounds may lack the information and guidance needed to navigate broad choice effectively.'
    },
    {
      label: 'F',
      text: 'A growing consensus among practitioners favours what might be called structured autonomy: the deliberate design of bounded choice within carefully sequenced frameworks. Rather than offering unlimited freedom or imposing rigid prescription, educators define a space of meaningful decisions — which of several elective modules to pursue, how to present a research project, in what depth to explore a particular theme — while ensuring that foundational knowledge and skills are systematically developed. This approach attempts to harness the motivational benefits of agency while managing cognitive load through scaffolding. Empirical evaluations of such models generally report positive outcomes, though the optimal degree of constraint appears to vary with subject matter, learner age, and institutional context.'
    },
    {
      label: 'G',
      text: 'Underlying these debates is a question that cannot be resolved by empirical research alone: what is education ultimately for? If the primary goal is the efficient transmission of a defined body of knowledge, then prescriptive curricula may be appropriate and autonomy a secondary concern. If, however, education aims to develop self-regulating, curious individuals capable of directing their own intellectual growth beyond formal schooling, then preserving authentic agency becomes indispensable, even at some cost to short-term performance metrics. The tension between these aims is not new — it has animated philosophical debates about education for centuries — but it takes on fresh urgency in an era when lifelong learning is not merely desirable but widely regarded as essential for participation in a rapidly changing workforce and society.'
    }
  ],
  groups: [
    {
      type: 'matchingHeadings',
      range: [27, 31],
      instructions: 'The passage has seven paragraphs, A–G. Choose the correct heading for paragraphs B–F from the list of headings below. Write the correct number, i–viii.',
      headings: [
        { id: 'i',    text: 'The competing goals that define educational philosophy' },
        { id: 'ii',   text: 'Why freedom to choose can interfere with the learning process itself' },
        { id: 'iii',  text: 'Contrasting approaches used by different educational systems' },
        { id: 'iv',   text: 'An approach that balances direction with learner agency' },
        { id: 'v',    text: 'The psychological conditions required for sustained motivation' },
        { id: 'vi',   text: 'Contradictory findings from studies comparing teaching methods' },
        { id: 'vii',  text: 'Historical evidence for the advantages of prescriptive education' },
        { id: 'viii', text: 'The assumption behind giving students control over their studies' }
      ],
      items: [
        {
          number: 27,
          id: 't1-q27',
          paragraph: 'B',
          answer: 'ii',
          evidence: {
            paragraph: 'B',
            quote: 'cognitive resources that might otherwise support the actual acquisition of knowledge'
          },
          explanation: 'Paragraph B explains the cognitive load paradox: how choosing can consume resources needed for learning.'
        },
        {
          number: 28,
          id: 't1-q28',
          paragraph: 'C',
          answer: 'v',
          evidence: {
            paragraph: 'C',
            quote: 'intrinsic motivation — the drive to engage with an activity for its own reward'
          },
          explanation: 'Paragraph C describes self-determination theory and the three needs for sustained motivation.'
        },
        {
          number: 29,
          id: 't1-q29',
          paragraph: 'D',
          answer: 'vi',
          evidence: {
            paragraph: 'D',
            quote: 'The evidence from comparative studies of different instructional designs is genuinely mixed'
          },
          explanation: 'Paragraph D reviews mixed evidence from comparative studies.'
        },
        {
          number: 30,
          id: 't1-q30',
          paragraph: 'E',
          answer: 'iii',
          evidence: {
            paragraph: 'E',
            quote: 'Educational institutions respond to these tensions in varied and sometimes contradictory ways'
          },
          explanation: 'Paragraph E contrasts prescriptive and fully elective institutional approaches.'
        },
        {
          number: 31,
          id: 't1-q31',
          paragraph: 'F',
          answer: 'iv',
          evidence: {
            paragraph: 'F',
            quote: 'structured autonomy: the deliberate design of bounded choice within carefully sequenced frameworks'
          },
          explanation: 'Paragraph F introduces the structured autonomy model balancing direction and agency.'
        }
      ]
    },
    {
      type: 'trueFalseNotGiven',
      range: [32, 36],
      instructions: 'Do the following statements agree with the claims of the writer in Reading Passage 3? Write TRUE if the statement agrees with the claims of the writer, FALSE if the statement contradicts the claims of the writer, or NOT GIVEN if it is impossible to say what the writer thinks about this.',
      items: [
        {
          number: 32,
          id: 't1-q32',
          statement: 'Digital personalised learning platforms always improve academic outcomes',
          answer: 'FALSE',
          evidence: {
            paragraph: 'A',
            quote: 'the empirical picture is considerably more complex than reformers typically acknowledge'
          },
          explanation: 'Paragraph A explicitly contradicts the idea that greater autonomy is unambiguously beneficial.'
        },
        {
          number: 33,
          id: 't1-q33',
          statement: 'Learners with extensive subject knowledge benefit more from autonomous learning than beginners do',
          answer: 'TRUE',
          evidence: {
            paragraph: 'D',
            quote: 'Experts, by contrast, often benefit from autonomy precisely because their existing knowledge provides a framework'
          },
          explanation: 'Paragraph D states experts benefit from autonomy while novices often do not.'
        },
        {
          number: 34,
          id: 't1-q34',
          statement: 'Prescriptive curricula tend to produce learners who feel the curriculum is externally imposed',
          answer: 'TRUE',
          evidence: {
            paragraph: 'E',
            quote: 'risk producing disengaged learners who experience the curriculum as an external constraint'
          },
          explanation: 'Paragraph E warns that prescriptive systems risk disengagement from learners who feel constrained.'
        },
        {
          number: 35,
          id: 't1-q35',
          statement: 'Students from disadvantaged backgrounds perform equally well under elective systems',
          answer: 'FALSE',
          evidence: {
            paragraph: 'E',
            quote: 'can generate significant attainment gaps, particularly along socioeconomic lines'
          },
          explanation: 'Paragraph E states that elective systems can produce attainment gaps along socioeconomic lines.'
        },
        {
          number: 36,
          id: 't1-q36',
          statement: 'The question of what education is for has only recently become a source of debate',
          answer: 'FALSE',
          evidence: {
            paragraph: 'G',
            quote: 'it has animated philosophical debates about education for centuries'
          },
          explanation: 'Paragraph G notes this debate has continued for centuries, not just recently.'
        }
      ]
    },
    {
      type: 'sentenceCompletion',
      range: [37, 40],
      instructions: 'Complete the sentences below. Choose NO MORE THAN TWO WORDS from the passage for each answer.',
      wordLimit: 'NO MORE THAN TWO WORDS',
      items: [
        {
          number: 37,
          id: 't1-q37',
          sentence: 'The mental workspace in which new information is processed is known as ____.',
          answers: ['working memory'],
          evidence: {
            paragraph: 'B',
            quote: 'Working memory — the mental workspace in which new information is processed'
          },
          explanation: 'Paragraph B defines working memory as the mental workspace for processing information.'
        },
        {
          number: 38,
          id: 't1-q38',
          sentence: 'According to self-determination theory, one of the three psychological needs for intrinsic motivation is ____.',
          answers: ['competence', 'relatedness', 'autonomy'],
          evidence: {
            paragraph: 'C',
            quote: 'three psychological needs: competence, relatedness, and autonomy'
          },
          explanation: 'Paragraph C lists competence, relatedness, and autonomy as the three needs.'
        },
        {
          number: 39,
          id: 't1-q39',
          sentence: 'The structured autonomy model uses ____ to help manage cognitive load.',
          answers: ['scaffolding'],
          evidence: {
            paragraph: 'F',
            quote: 'managing cognitive load through scaffolding'
          },
          explanation: 'Paragraph F states that scaffolding manages cognitive load in structured autonomy models.'
        },
        {
          number: 40,
          id: 't1-q40',
          sentence: 'The writer suggests that in an era of rapid change, ____ is widely considered necessary for workforce participation.',
          answers: ['lifelong learning'],
          evidence: {
            paragraph: 'G',
            quote: 'lifelong learning is not merely desirable but widely regarded as essential'
          },
          explanation: 'Paragraph G states lifelong learning is essential for participation in a changing workforce.'
        }
      ]
    }
  ]
};

test01.passages.push(passage3);

console.log(JSON.stringify([test01], null, 2));
