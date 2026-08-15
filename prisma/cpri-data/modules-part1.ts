// CPRI GA seed data — Modules 1-2 (History, Geography)
import type { ModuleSeed } from "./types";

export const MODULES_PART1: ModuleSeed[] = [
  {
    code: "M1",
    name: "Indian History",
    description: "Ancient, medieval and modern India. Modern India is the highest-priority segment.",
    icon: "ScrollText",
    color: "#f59e0b",
    topics: [
      {
        code: "M1.T1",
        name: "Ancient India — Indus Valley",
        kps: [
          {
            title: "Indus Valley Civilization — period and extent",
            coreFact:
              "IVC (c. 2500–1900 BCE) flourished along the Indus river system; major sites: Harappa (Punjab), Mohenjo-daro (Sindh), Dholavira (Gujarat), Lothal (Gujarat).",
            whyItMatters: "Site–state association is a top CPRI GA repeated pattern.",
            memoryHook: "HaLo-DhMo: Harappa, Lothal, Dholavira, Mohenjo-daro.",
            examTrap: "Lothal is famous for the dockyard, not Harappa.",
            relatedFacts: [
              "Also called Harappan civilization",
              "Earliest known planned cities with grid layout",
              "Dholavira had a water reservoir system",
            ],
            difficulty: "EASY",
            importance: 5,
            cpriRelevance: 4,
            questions: [
              {
                text: "The Harappan dockyard is associated with which site?",
                options: ["Harappa", "Mohenjo-daro", "Lothal", "Dholavira"],
                correct: 2,
                explanation: "Lothal (Gujarat) had the earliest known dockyard of the Harappan civilization.",
                difficulty: "EASY",
              },
              {
                text: "Which of the following was a Harappan site located in present-day Gujarat?",
                options: ["Harappa", "Mohenjo-daro", "Dholavira", "Banawali"],
                correct: 2,
                explanation: "Dholavira and Lothal are in Gujarat; Harappa and Mohenjo-daro are in Pakistan.",
                difficulty: "MEDIUM",
              },
            ],
          },
          {
            title: "IVC — town planning and drainage",
            coreFact:
              "IVC cities were grid-planned with baked-brick houses and covered drainage — the world's earliest planned urban sanitation system.",
            whyItMatters: "Urban planning is the defining, frequently asked feature of IVC.",
            difficulty: "EASY",
            importance: 4,
            cpriRelevance: 4,
            questions: [
              {
                text: "What was the most distinctive feature of Indus Valley cities?",
                options: [
                  "Walled palaces",
                  "Grid street planning and covered drains",
                  "Temple complexes",
                  "Underground burial chambers",
                ],
                correct: 1,
                explanation: "Grid planning with covered brick drains was unique to Harappan urban planning.",
                difficulty: "EASY",
              },
            ],
          },
          {
            title: "IVC — seals, script and religion",
            coreFact:
              "The Pashupati seal (proto-Shiva), the Great Bath at Mohenjo-daro, and the undeciphered pictographic script are signature IVC findings.",
            whyItMatters: "Seal + site + deity combinations are classic GA questions.",
            memoryHook: "Pashupati seal = proto-Shiva, links IVC to later Shaivism.",
            difficulty: "MEDIUM",
            importance: 4,
            cpriRelevance: 4,
            questions: [
              {
                text: "The 'Pashupati seal' of the Indus Valley depicts which figure?",
                options: [
                  "Mother goddess",
                  "Proto-Shiva seated in yogic posture",
                  "Bull sacrifice",
                  "Tree worship",
                ],
                correct: 1,
                explanation:
                  "The seal shows a horned figure in a yogic pose, identified by John Marshall as proto-Shiva.",
                difficulty: "MEDIUM",
              },
              {
                text: "The Great Bath was discovered at which Indus site?",
                options: ["Harappa", "Lothal", "Mohenjo-daro", "Kalibangan"],
                correct: 2,
                explanation: "The Great Bath is at Mohenjo-daro, the largest IVC site.",
                difficulty: "EASY",
              },
            ],
          },
        ],
      },
      {
        code: "M1.T2",
        name: "Ancient India — Vedic Period",
        kps: [
          {
            title: "Four Vedas and their content",
            coreFact:
              "Rigveda (oldest, hymns), Samaveda (melodies, origin of Indian music), Yajurveda (ritual formulae), Atharvaveda (everyday life, medicine).",
            whyItMatters: "Veda–content association is a very frequent GK question.",
            memoryHook: "Rig=Hymns, Sama=Songs, Yajur=Yajna (rituals), Atharva=Daily life.",
            difficulty: "EASY",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "Which Veda is a collection of hymns in praise of deities?",
                options: ["Samaveda", "Yajurveda", "Rigveda", "Atharvaveda"],
                correct: 2,
                explanation: "The Rigveda contains 1,028 hymns organised in ten mandalas.",
                difficulty: "EASY",
              },
              {
                text: "The 'Gayatri Mantra' is found in which Veda?",
                options: ["Rigveda", "Samaveda", "Atharvaveda", "Yajurveda"],
                correct: 0,
                explanation: "The Gayatri Mantra appears in Rigveda 3.62.10, addressed to Savitri.",
                difficulty: "MEDIUM",
              },
            ],
          },
          {
            title: "Later Vedic period — iron and janapadas",
            coreFact:
              "The later Vedic period (1000–600 BCE) saw iron tools, Painted Grey Ware pottery, and the emergence of janapadas; Kuru and Panchala were prominent kingdoms.",
            whyItMatters: "Transition from tribal to territorial states is a standard exam narrative.",
            difficulty: "MEDIUM",
            importance: 3,
            cpriRelevance: 3,
          },
        ],
      },
      {
        code: "M1.T3",
        name: "Ancient India — Buddhism & Jainism",
        kps: [
          {
            title: "Buddha's life and core teachings",
            coreFact:
              "Buddha (Siddhartha Gautama, 563–483 BCE): born Lumbini, enlightened at Bodh Gaya, first sermon at Sarnath, died at Kushinagar. He taught the Four Noble Truths and the Eightfold Path.",
            whyItMatters: "Life-events of the Buddha are a fixed exam favourite.",
            memoryHook: "B-L-E-K: Born Lumbini, Enlightenment Bodh Gaya, first sermon Sarnath, Kushi(nagar) = death.",
            examTrap: "First sermon = Sarnath; Buddha died at Kushinagar, not Lumbini.",
            difficulty: "EASY",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "Buddha delivered his first sermon at which place?",
                options: ["Bodh Gaya", "Sarnath", "Lumbini", "Kushinagar"],
                correct: 1,
                explanation:
                  "The Dharmachakra Pravartana (first sermon) was at Sarnath near Varanasi.",
                difficulty: "EASY",
              },
              {
                text: "Lumbini, Buddha's birthplace, is in which modern country?",
                options: ["India", "Bangladesh", "Nepal", "Myanmar"],
                correct: 2,
                explanation: "Lumbini lies in present-day Nepal near the Indian border.",
                difficulty: "MEDIUM",
              },
            ],
          },
          {
            title: "Mahavira and Jainism",
            coreFact:
              "Vardhamana Mahavira (24th Tirthankara, born Kundagrama near Vaishali) taught the five vows: Ahimsa, Satya, Asteya, Brahmacharya, Aparigraha.",
            whyItMatters: "Five vows + 24th Tirthankara is the standard Jainism question.",
            difficulty: "EASY",
            importance: 4,
            cpriRelevance: 4,
            questions: [
              {
                text: "How many Tirthankaras are recognised in Jain tradition, with Mahavira as the last?",
                options: ["12", "18", "24", "30"],
                correct: 2,
                explanation: "Jain tradition recognises 24 Tirthankaras; Mahavira was the 24th.",
                difficulty: "EASY",
              },
            ],
          },
        ],
      },
      {
        code: "M1.T4",
        name: "Ancient India — Mauryan & Gupta Empires",
        kps: [
          {
            title: "Mauryan Empire and Ashoka",
            coreFact:
              "Chandragupta Maurya (c. 321 BCE, guided by Chanakya/Kautilya) founded the first pan-Indian empire; Ashoka (r. 268–232 BCE) embraced Buddhism after the Kalinga War and spread Dhamma via edicts.",
            whyItMatters: "Kalinga War → Dhamma → edicts is the most-tested Mauryan chain.",
            difficulty: "EASY",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "The Kalinga War, which transformed Ashoka, was fought in which year?",
                options: ["261 BCE", "321 BCE", "273 BCE", "232 BCE"],
                correct: 0,
                explanation:
                  "The Kalinga War (c. 261 BCE) led Ashoka to embrace non-violence and Dhamma.",
                difficulty: "MEDIUM",
              },
              {
                text: "Who authored the 'Arthashastra'?",
                options: ["Ashoka", "Chanakya (Kautilya)", "Megasthenes", "Chandragupta II"],
                correct: 1,
                explanation: "Kautilya/Chanakya wrote the Arthashastra, a treatise on statecraft.",
                difficulty: "EASY",
              },
            ],
          },
          {
            title: "Gupta Empire — Golden Age",
            coreFact:
              "The Gupta Empire (c. 320–550 CE) is called the Golden Age of India: Aryabhata (astronomy/mathematics), Varahamihira, Kalidasa (Abhijnanasakuntalam), and the Iron Pillar of Delhi.",
            whyItMatters: "Scholar–work associations are the common Gupta questions.",
            difficulty: "EASY",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "'Abhijnanasakuntalam' was written by which classical poet?",
                options: ["Aryabhata", "Banabhatta", "Kalidasa", "Bhasa"],
                correct: 2,
                explanation: "Kalidasa wrote Abhijnanasakuntalam, Meghaduta and Raghuvamsa.",
                difficulty: "EASY",
              },
              {
                text: "Which mathematician-astronomer of the Gupta age described the Earth's rotation?",
                options: ["Aryabhata", "Brahmagupta", "Varahamihira", "Sushruta"],
                correct: 0,
                explanation:
                  "Aryabhata (c. 499 CE) described Earth's rotation and calculated pi precisely.",
                difficulty: "MEDIUM",
              },
            ],
          },
        ],
      },
      {
        code: "M1.T5",
        name: "Medieval India — Delhi Sultanate",
        kps: [
          {
            title: "Delhi Sultanate — dynasty order",
            coreFact:
              "Dynasty order: Slave (1206) → Khilji (1290) → Tughlaq (1320) → Sayyid (1414) → Lodi (1451). The Sultanate ended at the First Battle of Panipat (1526).",
            whyItMatters: "Dynasty chronology is a guaranteed 1-mark question.",
            memoryHook: "S-K-T-S-L (Slave, Khilji, Tughlaq, Sayyid, Lodi).",
            difficulty: "EASY",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "Which dynasty ruled Delhi immediately before the Khiljis?",
                options: ["Lodi", "Tughlaq", "Slave (Mamluk)", "Sayyid"],
                correct: 2,
                explanation: "Order: Slave → Khilji → Tughlaq → Sayyid → Lodi.",
                difficulty: "EASY",
              },
              {
                text: "The Delhi Sultanate ended after which battle?",
                options: [
                  "Battle of Tarain (1192)",
                  "First Battle of Panipat (1526)",
                  "Battle of Khanwa (1527)",
                  "Battle of Chausa (1539)",
                ],
                correct: 1,
                explanation: "Babur defeated Ibrahim Lodi at the First Battle of Panipat in 1526.",
                difficulty: "EASY",
              },
            ],
          },
          {
            title: "Alauddin Khilji's market reforms",
            coreFact:
              "Alauddin Khilji (r. 1296–1316) introduced price-control and market reforms with a centralized rationing system, and repelled Mongol invasions.",
            whyItMatters: "Alauddin's administration is a recurring medieval question.",
            difficulty: "MEDIUM",
            importance: 4,
            cpriRelevance: 4,
          },
          {
            title: "Muhammad bin Tughlaq's experiments",
            coreFact:
              "Muhammad bin Tughlaq's token currency and capital shift from Delhi to Daulatabad are classic administrative-experiment questions.",
            whyItMatters: "His controversial policies are exam favourites.",
            difficulty: "MEDIUM",
            importance: 4,
            cpriRelevance: 4,
            questions: [
              {
                text: "Muhammad bin Tughlaq shifted his capital from Delhi to which place?",
                options: ["Daulatabad", "Agra", "Lahore", "Jaunpur"],
                correct: 0,
                explanation: "He shifted the capital to Daulatabad (Devagiri) in the Deccan.",
                difficulty: "EASY",
              },
            ],
          },
        ],
      },
      {
        code: "M1.T6",
        name: "Medieval India — Mughal Empire",
        kps: [
          {
            title: "Mughal emperors and key events",
            coreFact:
              "Babur (1526, Panipat I) → Humayun → Akbar (1556, Panipat II; Din-i-Ilahi; Navaratnas) → Jahangir → Shah Jahan (Taj Mahal) → Aurangzeb (last great emperor, died 1707).",
            whyItMatters: "Ruler–event matches dominate Mughal GA.",
            memoryHook: "B-H-A-J-S-A (Babur, Humayun, Akbar, Jahangir, Shah Jahan, Aurangzeb).",
            difficulty: "EASY",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "The Taj Mahal was built by which Mughal emperor in memory of Mumtaz Mahal?",
                options: ["Akbar", "Jahangir", "Shah Jahan", "Aurangzeb"],
                correct: 2,
                explanation:
                  "Shah Jahan built the Taj Mahal (1632–1653), a UNESCO World Heritage site.",
                difficulty: "EASY",
              },
              {
                text: "Who among the following was NOT one of Akbar's 'Navaratnas'?",
                options: [
                  "Tansen",
                  "Birbal",
                  "Abdul Rahim Khan-i-Khanan",
                  "Sher Shah Suri",
                ],
                correct: 3,
                explanation:
                  "Sher Shah Suri preceded Akbar and was an Afghan ruler, not Akbar's courtier.",
                difficulty: "MEDIUM",
              },
            ],
          },
          {
            title: "Akbar's religious and administrative policies",
            coreFact:
              "Akbar introduced Din-i-Ilahi (1582), abolished Jizya (1564), established the Mansabdari system, and encouraged Sulh-i-kul (universal peace).",
            whyItMatters: "Akbar's policies are among the most repeated medieval questions.",
            difficulty: "MEDIUM",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "Which Mughal ruler abolished the Jizya tax?",
                options: ["Babur", "Humayun", "Akbar", "Aurangzeb"],
                correct: 2,
                explanation: "Akbar abolished Jizya in 1564; Aurangzeb reimposed it in 1679.",
                difficulty: "EASY",
              },
            ],
          },
        ],
      },
      {
        code: "M1.T7",
        name: "Modern India — European Arrival",
        kps: [
          {
            title: "European trading companies in India",
            coreFact:
              "Portuguese (Vasco da Gama 1498, first European) → Dutch (1602) → English (EIC 1600, first factory at Surat 1612) → French (1664).",
            whyItMatters: "Arrival order + first factory = fixed exam facts.",
            memoryHook: "P-D-E-F: Portuguese, Dutch, English, French.",
            difficulty: "EASY",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "Who was the first European to reach India by sea (1498)?",
                options: ["Columbus", "Vasco da Gama", "Francis Drake", "Robert Clive"],
                correct: 1,
                explanation: "Vasco da Gama landed at Calicut in 1498, opening the sea route.",
                difficulty: "EASY",
              },
              {
                text: "The English East India Company established its first factory in India at which place?",
                options: ["Calcutta", "Bombay", "Surat", "Madras"],
                correct: 2,
                explanation: "The first EIC factory was at Surat (1612) with a farman from Jahangir.",
                difficulty: "EASY",
              },
            ],
          },
          {
            title: "Carnatic Wars and Anglo-French rivalry",
            coreFact:
              "Three Carnatic Wars (1746–1763) between the English and French; the third ended with the Treaty of Paris (1763) — the French were confined to Pondicherry.",
            whyItMatters: "Carnatic Wars → French eclipse is a staple modern-history question.",
            difficulty: "MEDIUM",
            importance: 4,
            cpriRelevance: 4,
            questions: [
              {
                text: "The Treaty of Paris (1763) concluded which war?",
                options: [
                  "First Carnatic War",
                  "Second Carnatic War",
                  "Third Carnatic War",
                  "Battle of Plassey",
                ],
                correct: 2,
                explanation:
                  "The Third Carnatic War ended with the Treaty of Paris, ending French ambitions in India.",
                difficulty: "MEDIUM",
              },
            ],
          },
          {
            title: "Battle of Plassey (1757) and Buxar (1764)",
            coreFact:
              "Plassey (1757): Clive defeated Siraj-ud-Daulah with Mir Jafar's betrayal — foundation of British rule in Bengal. Buxar (1764): EIC defeated Mir Qasim, Shuja-ud-Daulah and Shah Alam II.",
            whyItMatters: "The two decisive battles of British conquest of Bengal.",
            difficulty: "EASY",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "In the Battle of Plassey (1757), Robert Clive defeated which Nawab of Bengal?",
                options: ["Mir Qasim", "Siraj-ud-Daulah", "Mir Jafar", "Alivardi Khan"],
                correct: 1,
                explanation: "Clive defeated Siraj-ud-Daulah; Mir Jafar's defection decided the battle.",
                difficulty: "EASY",
              },
              {
                text: "The Battle of Buxar (1764) was fought between the EIC and which alliance?",
                options: [
                  "Nizam and Tipu Sultan",
                  "Mir Qasim, Shuja-ud-Daulah and Shah Alam II",
                  "Hyder Ali and the French",
                  "Jats and Marathas",
                ],
                correct: 1,
                explanation:
                  "Mir Qasim, Shuja-ud-Daulah and Mughal emperor Shah Alam II were defeated at Buxar.",
                difficulty: "MEDIUM",
              },
            ],
          },
        ],
      },
      {
        code: "M1.T8",
        name: "Modern India — Governor-Generals & Viceroys",
        kps: [
          {
            title: "Key Governor-Generals and their acts",
            coreFact:
              "Hastings (Regulating Act 1773, first GG) → Cornwallis (Permanent Settlement 1793) → Wellesley (Subsidiary Alliance) → Bentinck (Sati abolition 1829) → Dalhousie (Doctrine of Lapse; railways 1853) → Canning (last GG, first Viceroy; 1857 Revolt).",
            whyItMatters: "GG → reform matching is a very high-frequency question area.",
            memoryHook: "H-C-W-B-D-C: Hastings, Cornwallis, Wellesley, Bentinck, Dalhousie, Canning.",
            difficulty: "MEDIUM",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "The Doctrine of Lapse was introduced by which Governor-General?",
                options: ["Lord Bentinck", "Lord Wellesley", "Lord Dalhousie", "Lord Curzon"],
                correct: 2,
                explanation:
                  "Dalhousie annexed states under the Doctrine of Lapse (e.g., Satara, Jhansi, Nagpur).",
                difficulty: "EASY",
              },
              {
                text: "Sati was abolished by which Governor-General in 1829?",
                options: ["Lord Dalhousie", "Lord William Bentinck", "Lord Auckland", "Lord Canning"],
                correct: 1,
                explanation: "Bentinck abolished Sati with Raja Ram Mohan Roy's support.",
                difficulty: "EASY",
              },
              {
                text: "Who was the first Viceroy of India?",
                options: ["Lord Canning", "Lord Dalhousie", "Lord Ripon", "Lord Mayo"],
                correct: 0,
                explanation:
                  "After the 1858 Government of India Act, Canning became the first Viceroy.",
                difficulty: "EASY",
              },
            ],
          },
        ],
      },
      {
        code: "M1.T9",
        name: "Modern India — Revolt of 1857",
        kps: [
          {
            title: "Revolt of 1857 — causes and leaders",
            coreFact:
              "Started 10 May 1857 at Meerut; leaders: Nana Saheb (Kanpur), Tantia Tope, Rani Lakshmibai (Jhansi), Kunwar Singh (Bihar), Bahadur Shah II (ceremonial head). Immediate cause: greased cartridges; rule passed to the Crown in 1858.",
            whyItMatters: "Leader–region matching is a top history pattern.",
            difficulty: "MEDIUM",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "The Revolt of 1857 began at which station on 10 May 1857?",
                options: ["Delhi", "Meerut", "Lucknow", "Kanpur"],
                correct: 1,
                explanation:
                  "Sepoys at Meerut revolted and marched to Delhi, proclaiming Bahadur Shah II emperor.",
                difficulty: "EASY",
              },
              {
                text: "Rani Lakshmibai led the Revolt of 1857 from which state?",
                options: ["Oudh", "Bihar", "Jhansi", "Punjab"],
                correct: 2,
                explanation:
                  "She defended Jhansi against the British and died in battle at Gwalior (1858).",
                difficulty: "EASY",
              },
            ],
          },
        ],
      },
      {
        code: "M1.T10",
        name: "Modern India — National Movement",
        kps: [
          {
            title: "INC — foundation and phases",
            coreFact:
              "INC founded 1885 by A.O. Hume at Bombay. Phases: Moderates (1885–1905) → Extremists (1905–1918, Lal-Bal-Pal) → Gandhian (1918–1947).",
            whyItMatters: "Founding year + phase mapping is essential.",
            memoryHook: "1885 Hume; Gokhale moderate; Lal-Bal-Pal extremists.",
            difficulty: "EASY",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "The Indian National Congress was founded in which year?",
                options: ["1875", "1885", "1895", "1905"],
                correct: 1,
                explanation:
                  "INC was founded on 28 December 1885 in Bombay under A.O. Hume's initiative.",
                difficulty: "EASY",
              },
              {
                text: "Who among the following was NOT an extremist leader of the INC?",
                options: [
                  "Bal Gangadhar Tilak",
                  "Bipin Chandra Pal",
                  "Lala Lajpat Rai",
                  "Gopal Krishna Gokhale",
                ],
                correct: 3,
                explanation:
                  "Gokhale was a Moderate; Lal (Lajpat Rai), Bal (Tilak), Pal were Extremists.",
                difficulty: "MEDIUM",
              },
            ],
          },
          {
            title: "Gandhian movements",
            coreFact:
              "Champaran (1917, indigo) → Kheda (1918) → Non-Cooperation (1920; Chauri Chaura 1922) → Civil Disobedience/Dandi March (1930, salt) → Quit India (1942, 'Do or Die').",
            whyItMatters: "Year + issue + movement matching is the highest-frequency Gandhian pattern.",
            memoryHook: "Champaran=Indigo, Dandi=Salt, Quit India=1942.",
            difficulty: "MEDIUM",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "Mahatma Gandhi launched the Civil Disobedience Movement in 1930 with which event?",
                options: [
                  "Champaran Satyagraha",
                  "Dandi March (Salt March)",
                  "Quit India",
                  "Kheda Satyagraha",
                ],
                correct: 1,
                explanation:
                  "The Dandi March (12 March–6 April 1930) against the salt tax launched Civil Disobedience.",
                difficulty: "EASY",
              },
              {
                text: "The Quit India Movement was launched in which year?",
                options: ["1930", "1935", "1942", "1945"],
                correct: 2,
                explanation: "Gandhi launched Quit India on 8 August 1942 with the call 'Do or Die'.",
                difficulty: "EASY",
              },
              {
                text: "The Non-Cooperation Movement was withdrawn in 1922 following which incident?",
                options: ["Jallianwala Bagh", "Chauri Chaura", "Kakori", "Nagpur session"],
                correct: 1,
                explanation:
                  "Violence at Chauri Chaura (Feb 1922) led Gandhi to withdraw Non-Cooperation.",
                difficulty: "MEDIUM",
              },
            ],
          },
          {
            title: "Constitutional developments — key Acts",
            coreFact:
              "Regulating Act 1773 → Pitt's India Act 1784 → GOI Act 1858 (Crown rule) → Councils Acts 1892/1909 (Minto-Morley) → 1919 (Montagu-Chelmsford, Dyarchy) → 1935 (provincial autonomy) → Indian Independence Act 1947.",
            whyItMatters: "Act → feature matching is a guaranteed polity-history crossover.",
            difficulty: "HARD",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "Dyarchy (dual government) was introduced in the provinces by which Act?",
                options: [
                  "Indian Councils Act 1909",
                  "Government of India Act 1919",
                  "Government of India Act 1935",
                  "Pitt's India Act 1784",
                ],
                correct: 1,
                explanation:
                  "The Montagu-Chelmsford reforms (1919 Act) introduced dyarchy at provincial level.",
                difficulty: "MEDIUM",
              },
              {
                text: "Provincial autonomy was granted by which Act?",
                options: [
                  "Act of 1909",
                  "Act of 1919",
                  "Government of India Act 1935",
                  "Indian Councils Act 1892",
                ],
                correct: 2,
                explanation:
                  "The 1935 Act provided provincial autonomy and dyarchy at the centre.",
                difficulty: "MEDIUM",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    code: "M2",
    name: "Indian Geography",
    description: "Physical geography, rivers, agriculture, minerals, industry and key locations.",
    icon: "Globe2",
    color: "#0ea5e9",
    topics: [
      {
        code: "M2.T1",
        name: "Physical Divisions",
        kps: [
          {
            title: "Six physical divisions of India",
            coreFact:
              "India's six physical divisions: (1) Northern Mountains (Himalayas), (2) Northern Plains, (3) Peninsular Plateau, (4) Indian Desert (Thar), (5) Coastal Plains, (6) Islands (Andaman-Nicobar, Lakshadweep).",
            whyItMatters: "A direct 1-mark question and base for other geography MCQs.",
            difficulty: "EASY",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "Which is the correct set of India's physical divisions?",
                options: [
                  "Mountains, Plains, Plateau, Desert, Coastal Plains, Islands",
                  "Mountains, Forests, Rivers, Deserts, Lakes, Islands",
                  "Plateau, Rivers, Mountains, Forests, Coastal Plains, Valleys",
                  "Hills, Plains, Rivers, Lakes, Desert, Islands",
                ],
                correct: 0,
                explanation:
                  "The six divisions are Himalayas, Northern Plains, Peninsular Plateau, Thar Desert, Coastal Plains and Islands.",
                difficulty: "EASY",
              },
            ],
          },
          {
            title: "Highest peaks of India",
            coreFact:
              "K2 (Godwin Austen, 8,611 m) is India's highest peak; Kangchenjunga (8,586 m) is India's highest peak entirely within its territory; Nanda Devi (7,816 m, Uttarakhand) is the highest fully-in-India peak besides Kangchenjunga.",
            whyItMatters: "Peak–height–state association is a standard question.",
            examTrap: "Kangchenjunga is India's highest wholly within India; K2 lies in Ladakh (PoK-administered).",
            difficulty: "MEDIUM",
            importance: 4,
            cpriRelevance: 4,
            questions: [
              {
                text: "Kangchenjunga, India's highest peak entirely within its borders, is located in which state?",
                options: ["Uttarakhand", "Sikkim", "Himachal Pradesh", "Arunachal Pradesh"],
                correct: 1,
                explanation: "Kangchenjunga (8,586 m) lies on the Sikkim–Nepal border.",
                difficulty: "EASY",
              },
            ],
          },
        ],
      },
      {
        code: "M2.T2",
        name: "Rivers — Himalayan",
        kps: [
          {
            title: "Ganga river system",
            coreFact:
              "The Ganga originates from the Gangotri Glacier (Gaumukh) as Bhagirathi; joins the Alaknanda at Devprayag to form the Ganga. Tributaries: Yamuna (Yamunotri), Son, Ghaghara, Gandak, Kosi; drains into the Bay of Bengal via the Sundarbans delta.",
            whyItMatters: "Source-glacier and tributary questions are the most repeated geography MCQs.",
            memoryHook: "Ganga=Gangotri, Yamuna=Yamunotri.",
            examTrap: "The Ganga is formed at Devprayag, not Haridwar.",
            difficulty: "MEDIUM",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "The Ganga river originates from which glacier?",
                options: ["Siachen Glacier", "Gangotri Glacier", "Zemu Glacier", "Pindari Glacier"],
                correct: 1,
                explanation:
                  "The Bhagirathi rises from the Gangotri Glacier (Gaumukh) at about 4,100 m.",
                difficulty: "EASY",
              },
              {
                text: "The Yamuna river rises from which glacier?",
                options: ["Gangotri", "Yamunotri", "Bandarpunch", "Milam"],
                correct: 1,
                explanation:
                  "The Yamuna rises from the Yamunotri Glacier on the Bandarpunch peak.",
                difficulty: "EASY",
              },
              {
                text: "The Alaknanda and Bhagirathi rivers meet at which place to form the Ganga?",
                options: ["Rishikesh", "Haridwar", "Devprayag", "Karnaprayag"],
                correct: 2,
                explanation: "The Alaknanda–Bhagirathi confluence at Devprayag forms the Ganga.",
                difficulty: "MEDIUM",
              },
            ],
          },
          {
            title: "Brahmaputra river system",
            coreFact:
              "The Brahmaputra originates from the Chemayungdung glacier (Kailash range, Tibet) as Tsangpo; enters India at Arunachal Pradesh (Siang/Dihang), flows through Assam, is called Jamuna in Bangladesh. Majuli (Assam) is the world's largest river island.",
            whyItMatters: "Brahmaputra's names in different countries are a classic question.",
            memoryHook: "Tsangpo (Tibet) → Siang/Dihang (Arunachal) → Brahmaputra (Assam) → Jamuna (Bangladesh).",
            difficulty: "MEDIUM",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "The Brahmaputra is known as 'Tsangpo' in which country?",
                options: ["Bangladesh", "Nepal", "Tibet (China)", "Bhutan"],
                correct: 2,
                explanation:
                  "In Tibet the Brahmaputra is called Tsangpo; in Bangladesh, Jamuna.",
                difficulty: "EASY",
              },
              {
                text: "Majuli, the world's largest river island, is located in which river?",
                options: ["Ganga", "Brahmaputra", "Godavari", "Yamuna"],
                correct: 1,
                explanation: "Majuli island in Assam lies in the Brahmaputra river.",
                difficulty: "EASY",
              },
            ],
          },
        ],
      },
      {
        code: "M2.T3",
        name: "Rivers — Peninsular",
        kps: [
          {
            title: "Godavari and Krishna",
            coreFact:
              "Godavari ('Dakshin Ganga', longest peninsular river, 1,465 km) rises at Trimbakeshwar (Maharashtra); Krishna rises at Mahabaleshwar; both flow east into the Bay of Bengal with deltas.",
            whyItMatters: "'Dakshin Ganga' = Godavari is the most asked peninsular river fact.",
            difficulty: "EASY",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "Which river is known as the 'Dakshin Ganga'?",
                options: ["Krishna", "Godavari", "Kaveri", "Narmada"],
                correct: 1,
                explanation: "The Godavari is called Dakshin Ganga for its length and sanctity.",
                difficulty: "EASY",
              },
              {
                text: "The Godavari river rises from which place?",
                options: ["Mahabaleshwar", "Trimbakeshwar", "Amarkantak", "Bhimashankar"],
                correct: 1,
                explanation: "The Godavari originates at Trimbakeshwar in Nashik, Maharashtra.",
                difficulty: "MEDIUM",
              },
            ],
          },
          {
            title: "Narmada and Tapti — west-flowing rivers",
            coreFact:
              "Narmada (rises at Amarkantak, MP) and Tapti (rises near Multai/Betul) flow west into the Arabian Sea through rift valleys; they form estuaries, not deltas.",
            whyItMatters: "'Which major rivers flow westward?' is a repeated exam trap.",
            examTrap: "Narmada/Tapti = west-flowing (estuaries); most peninsular rivers flow east (deltas).",
            difficulty: "MEDIUM",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "The Narmada river rises from which hill range?",
                options: ["Satpura", "Vindhya", "Amarkantak (Maikala)", "Western Ghats"],
                correct: 2,
                explanation: "The Narmada rises at Amarkantak in the Maikala range (MP).",
                difficulty: "MEDIUM",
              },
              {
                text: "Which of the following rivers flows into the Arabian Sea?",
                options: ["Godavari", "Krishna", "Narmada", "Kaveri"],
                correct: 2,
                explanation: "Narmada and Tapti are the two major west-flowing peninsular rivers.",
                difficulty: "EASY",
              },
            ],
          },
          {
            title: "Kaveri and its delta",
            coreFact:
              "Kaveri ('Ganga of the South') rises at Talakaveri (Brahmagiri hills, Karnataka), passes through Tamil Nadu and empties near Poompuhar; the Grand Anicut (Kallanai) dam was built by Karikala Chola.",
            whyItMatters: "Kaveri delta and dam questions appear regularly.",
            difficulty: "MEDIUM",
            importance: 4,
            cpriRelevance: 4,
          },
        ],
      },
      {
        code: "M2.T4",
        name: "Dams, Lakes & Waterfalls",
        kps: [
          {
            title: "Major dams and their rivers",
            coreFact:
              "Bhakra (Sutlej, HP — highest gravity dam) → Tehri (Bhagirathi, Uttarakhand — tallest, 260.5 m) → Sardar Sarovar (Narmada, Gujarat) → Nagarjuna Sagar (Krishna) → Hirakud (Mahanadi, Odisha — longest) → Idukki (Periyar, Kerala — arch dam).",
            whyItMatters: "Dam ↔ river ↔ state is one of the most frequent GA combinations.",
            memoryHook: "Bhakra=Sutlej, Tehri=Bhagirathi, Hirakud=Mahanadi (longest), Idukki=Periyar.",
            difficulty: "MEDIUM",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "The Bhakra Nangal Dam is built on which river?",
                options: ["Beas", "Sutlej", "Ravi", "Chenab"],
                correct: 1,
                explanation: "Bhakra Nangal on the Sutlej is India's highest gravity dam.",
                difficulty: "EASY",
              },
              {
                text: "The Hirakud Dam, India's longest dam, is built on which river?",
                options: ["Godavari", "Krishna", "Mahanadi", "Narmada"],
                correct: 2,
                explanation: "Hirakud Dam on the Mahanadi in Odisha is India's longest dam.",
                difficulty: "EASY",
              },
              {
                text: "The Idukki Dam, an arch dam, is built on which river?",
                options: ["Periyar", "Bharathapuzha", "Pamba", "Chalakudy"],
                correct: 0,
                explanation: "Idukki, India's largest arch dam, spans the Periyar in Kerala.",
                difficulty: "MEDIUM",
              },
            ],
          },
          {
            title: "Major lakes of India",
            coreFact:
              "Wular (J&K) is the largest freshwater lake in India; Chilika (Odisha) is the largest coastal lagoon; Vembanad (Kerala) is the longest lake; Sambhar (Rajasthan) is the largest inland salt lake.",
            whyItMatters: "Largest/salt/lagoon classification is a common static-GK question.",
            memoryHook: "Wular=freshwater, Sambhar=salt, Chilika=lagoon, Vembanad=longest.",
            difficulty: "MEDIUM",
            importance: 4,
            cpriRelevance: 4,
            questions: [
              {
                text: "Which is the largest freshwater lake in India?",
                options: ["Chilika", "Wular", "Sambhar", "Dal"],
                correct: 1,
                explanation: "Wular Lake in Jammu & Kashmir is India's largest freshwater lake.",
                difficulty: "EASY",
              },
              {
                text: "Sambhar Lake, the largest inland salt lake of India, is in which state?",
                options: ["Gujarat", "Rajasthan", "Madhya Pradesh", "Punjab"],
                correct: 1,
                explanation: "Sambhar Lake lies in Rajasthan and is a key salt-producing lake.",
                difficulty: "EASY",
              },
            ],
          },
          {
            title: "Famous waterfalls of India",
            coreFact:
              "Jog (Karnataka, Sharavati river) is India's highest waterfall (253 m, single drop); Kunchikal is the highest tiered waterfall (455 m); Nohkalikai (Meghalaya) is India's tallest plunge waterfall (340 m).",
            whyItMatters: "Waterfall ↔ river ↔ state matching appears in static GK.",
            difficulty: "HARD",
            importance: 3,
            cpriRelevance: 3,
            questions: [
              {
                text: "Jog Falls, one of India's highest waterfalls, is formed by which river?",
                options: ["Kaveri", "Sharavati", "Krishna", "Tungabhadra"],
                correct: 1,
                explanation: "Jog Falls on the Sharavati river in Karnataka drops 253 m.",
                difficulty: "EASY",
              },
            ],
          },
        ],
      },
      {
        code: "M2.T5",
        name: "Agriculture & Irrigation",
        kps: [
          {
            title: "Crop seasons of India",
            coreFact:
              "Kharif (June–Oct: rice, cotton, jowar, bajra), Rabi (Oct–March: wheat, gram, mustard, barley), Zaid (summer: watermelon, cucumber, fodder). Rice is the largest food crop by area; India is the largest producer of milk, pulses and spices.",
            whyItMatters: "Crop-season matching is a guaranteed agriculture question.",
            memoryHook: "Kharif=rainy-season crops (rice, cotton); Rabi=winter crops (wheat, mustard).",
            difficulty: "MEDIUM",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "Wheat is a crop of which season in India?",
                options: ["Kharif", "Rabi", "Zaid", "Both Kharif and Rabi"],
                correct: 1,
                explanation: "Wheat is sown in winter (Rabi) and harvested around March–April.",
                difficulty: "EASY",
              },
              {
                text: "Cotton is primarily a crop of which season?",
                options: ["Rabi", "Zaid", "Kharif", "Autumn"],
                correct: 2,
                explanation: "Cotton is a Kharif crop sown with the onset of the monsoon.",
                difficulty: "MEDIUM",
              },
            ],
          },
          {
            title: "Green Revolution",
            coreFact:
              "The Green Revolution (mid-1960s) led by M.S. Swaminathan and Norman Borlaug introduced high-yielding wheat and rice varieties (HYV), boosting foodgrain production; primarily benefited wheat-growing north-west India (Punjab, Haryana).",
            whyItMatters: "Father + crops + regions are the standard Green Revolution questions.",
            difficulty: "MEDIUM",
            importance: 4,
            cpriRelevance: 4,
            questions: [
              {
                text: "Who is called the 'Father of the Green Revolution in India'?",
                options: [
                  "Norman Borlaug",
                  "M.S. Swaminathan",
                  "Verghese Kurien",
                  "C. Subramaniam",
                ],
                correct: 1,
                explanation:
                  "M.S. Swaminathan led India's Green Revolution; Borlaug provided the HYV seeds.",
                difficulty: "EASY",
              },
            ],
          },
        ],
      },
      {
        code: "M2.T6",
        name: "Minerals & Industry",
        kps: [
          {
            title: "Major minerals and states",
            coreFact:
              "Iron ore: Odisha (largest), Chhattisgarh, Karnataka. Coal: Jharkhand (largest reserves), Odisha, Chhattisgarh. Bauxite: Odisha (largest), Gujarat. Manganese: Odisha, MP. Mica: Jharkhand, Andhra Pradesh, Rajasthan. Petroleum: Rajasthan (largest onshore), Gujarat, Assam.",
            whyItMatters: "Mineral ↔ leading state is a top-5 static GK pattern.",
            memoryHook: "Coal=Jharkhand, Bauxite=Odisha, Iron=Odisha, Petroleum=Rajasthan.",
            difficulty: "MEDIUM",
            importance: 5,
            cpriRelevance: 5,
            questions: [
              {
                text: "Which state is the largest producer of iron ore in India?",
                options: ["Karnataka", "Odisha", "Jharkhand", "Goa"],
                correct: 1,
                explanation:
                  "Odisha produces the largest share of iron ore in India (Keonjhar, Sundargarh).",
                difficulty: "MEDIUM",
              },
              {
                text: "Which state has the largest coal reserves in India?",
                options: ["West Bengal", "Jharkhand", "Madhya Pradesh", "Telangana"],
                correct: 1,
                explanation:
                  "Jharkhand holds the largest coal reserves (Jharia, Bokaro, Dhanbad fields).",
                difficulty: "MEDIUM",
              },
            ],
          },
          {
            title: "Major industries and hubs",
            coreFact:
              "Steel: TISCO Jamshedpur (first steel plant, 1907), Bhilai, Rourkela, Bokaro. Cotton textiles: Mumbai ('Cottonopolis'), Ahmedabad. Automobiles: Chennai ('Detroit of Asia'), Pune. IT: Bengaluru ('Silicon Valley of India'), Hyderabad. Dams feed power to industry.",
            whyItMatters: "Industry-city nicknames are repeated static GK questions.",
            memoryHook: "Cottonopolis=Mumbai, Detroit of Asia=Chennai, Silicon Valley of India=Bengaluru.",
            difficulty: "MEDIUM",
            importance: 4,
            cpriRelevance: 4,
            questions: [
              {
                text: "Which city is known as the 'Silicon Valley of India'?",
                options: ["Hyderabad", "Bengaluru", "Pune", "Chennai"],
                correct: 1,
                explanation: "Bengaluru hosts the largest IT cluster in India.",
                difficulty: "EASY",
              },
              {
                text: "Which city is known as the 'Detroit of Asia'?",
                options: ["Pune", "Gurugram", "Chennai", "Mumbai"],
                correct: 2,
                explanation: "Chennai is a major automobile-manufacturing hub.",
                difficulty: "MEDIUM",
              },
            ],
          },
        ],
      },
    ],
  },
];
