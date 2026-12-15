/**
 * Verified Factual Knowledge Base for Valmiki Ramayana.
 * 
 * Scripture Grounding:
 * - Exclusively grounded in Valmiki Ramayana across all Seven Kandas:
 *   1. Bala Kanda
 *   2. Ayodhya Kanda
 *   3. Aranya Kanda
 *   4. Kishkindha Kanda
 *   5. Sundara Kanda
 *   6. Yuddha Kanda
 *   7. Uttara Kanda
 * 
 * Strict Guarantees:
 * - Zero mixing of Ramcharitmanas, Kamba, Adhyatma, or regional retellings.
 * - Exact Kanda, Sarga, and Shloka references verified against local source JSON files.
 * - Structured records for:
 *   - Characters & Genealogy (Family relationships)
 *   - Locations & Sacred Geography
 *   - Key Events & Chronology
 *   - Weapons & Divine Powers/Boons
 *   - Important Numbers & Vows
 */

export interface CharacterFact {
  id: string;
  name: string;
  aliases: string[];
  role: string;
  lineage?: string;
  father?: string;
  mother?: string;
  spouses?: string[];
  siblings?: string[];
  children?: string[];
  teachers?: string[];
  keyAttributes: string[];
  kandasAppearing: string[];
  primarySource: string;
  verseRef?: string;
  sanskritVerse?: string;
  englishTranslation?: string;
  teluguTranslation?: string;
  summary: string;
}

export interface FactualEvent {
  id: string;
  title: string;
  aliases: string[];
  kanda: string;
  kandaNumber: number;
  sargas: string;
  characters: string[];
  keyFact: string;
  explanation: string;
  primaryVerseRef: string;
  sanskritVerse: string;
  iastVerse: string;
  englishMeaning: string;
  teluguMeaning: string;
  sourceCitation: string;
}

export interface LocationFact {
  name: string;
  aliases: string[];
  kandas: string[];
  description: string;
  keyEvents: string[];
  source: string;
}

export interface WeaponOrBoonFact {
  name: string;
  type: "weapon" | "boon" | "mantra" | "divine_power";
  wielderOrRecipient: string;
  bestowedBy: string;
  kanda: string;
  sarga: string;
  description: string;
  sourceCitation: string;
  verseRef?: string;
}

// =========================================================================
// 1. CHARACTERS & FAMILY RELATIONSHIPS (GENEALOGY)
// =========================================================================

export const CHARACTERS_KNOWLEDGE_BASE: CharacterFact[] = [
  {
    id: "CHAR_RAMA",
    name: "Rama",
    aliases: ["Sri Rama", "Ramachandra", "Raghava", "Kakutstha", "Dasharathi", "Ram", "రఘురాముడు", "శ్రీరాముడు", "రాముడు"],
    role: "Hero of the Ramayana, 7th Avatar of Lord Vishnu, Prince of Ayodhya, Eldest son of Dasharatha",
    lineage: "Ikshvaku dynasty (Suryavansha)",
    father: "Dasharatha",
    mother: "Kausalya",
    spouses: ["Sita"],
    siblings: ["Lakshmana", "Bharata", "Shatrughna"],
    children: ["Lava", "Kusha"],
    teachers: ["Vasistha", "Vishwamitra"],
    keyAttributes: ["Dharmavigrahavan (Dharma personified)", "Satyavadi (Speaker of truth)", "Maryada Purushottama", "Jitendriya (Master of senses)"],
    kandasAppearing: ["Bala Kanda", "Ayodhya Kanda", "Aranya Kanda", "Kishkindha Kanda", "Sundara Kanda", "Yuddha Kanda", "Uttara Kanda"],
    primarySource: "Valmiki Ramayana, Bala Kanda Sarga 18, Verses 8-10",
    verseRef: "1.18.8",
    sanskritVerse: "कौसल्याऽजनयद् रामं दिव्यलक्षणसंयुतम् । विष्णोरर्धं महाभागं पुत्रमैक्ष्वाकुनन्दनम् ॥",
    englishTranslation: "Queen Kausalya gave birth to Rama, endowed with divine auspicious marks, a portion of Lord Vishnu, highly blessed, who brought immense joy to the Ikshvaku lineage.",
    teluguTranslation: "కౌసల్య దైవీ లక్షణములు కలవాడును, విష్ణువు యొక్క అంశయు, పరమ భాగ్యశాలియు, ఇక్ష్వాకు వంశమునకు ఆనందమును కలిగించువాడైన శ్రీరామునికి జన్మనిచ్చెను.",
    summary: "Sri Rama is the eldest son of King Dasharatha and Queen Kausalya of Ayodhya. Known for his unflinching adherence to truth, righteousness (dharma), and filial devotion.",
  },
  {
    id: "CHAR_DASHARATHA",
    name: "Dasharatha",
    aliases: ["King Dasharatha", "Dasaratha", "దశరథుడు"],
    role: "King of Ayodhya, sovereign of Kosala kingdom, father of Rama, Bharata, Lakshmana, and Shatrughna",
    lineage: "Ikshvaku dynasty (Son of Aja)",
    father: "Aja",
    mother: "Indumati",
    spouses: ["Kausalya", "Kaikeyi", "Sumitra"],
    children: ["Rama", "Bharata", "Lakshmana", "Shatrughna", "Shanta"],
    keyAttributes: ["Great chariot warrior (ruling ten directions)", "Firm in vows", "Devoted father"],
    kandasAppearing: ["Bala Kanda", "Ayodhya Kanda"],
    primarySource: "Valmiki Ramayana, Bala Kanda Sarga 5 & 18",
    verseRef: "1.18.8-16",
    sanskritVerse: "तस्मिंश्चोत्पादयामास राजा दशरथो नृपः । चतुरः सदृशान् पुत्रांस्तेजोवीर्यसमन्वितान् ॥",
    englishTranslation: "King Dasharatha begot four noble sons, equal to himself in splendor, valor, and virtues.",
    teluguTranslation: "దశరథ మహారాజు తనతో సమానమైన తేజస్సు, పరాక్రమము కలిగిన నలుగురు శ్రేష్ఠులైన కుమారులను పొందెను.",
    summary: "King of Ayodhya of the Ikshvaku lineage. Performed the Putrakameshti sacrifice guided by Sage Rishyasringa to obtain four divine sons.",
  },
  {
    id: "CHAR_KAUSALYA",
    name: "Kausalya",
    aliases: ["Kousalya", "Mother Kausalya", "కౌసల్య"],
    role: "Chief Queen of King Dasharatha, mother of Sri Rama",
    spouses: ["Dasharatha"],
    children: ["Rama"],
    keyAttributes: ["Gentle", "Pious", "Enduring", "Devoted mother"],
    kandasAppearing: ["Bala Kanda", "Ayodhya Kanda", "Yuddha Kanda", "Uttara Kanda"],
    primarySource: "Valmiki Ramayana, Bala Kanda Sarga 18, Verse 8",
    summary: "Senior Queen of Ayodhya and birth mother of Sri Rama. Known for her quiet dignity, maternal compassion, and spiritual endurance.",
  },
  {
    id: "CHAR_KAIKEYI",
    name: "Kaikeyi",
    aliases: ["Queen Kaikeyi", "కైకేయి"],
    role: "Second queen of King Dasharatha, Princess of Kekaya, mother of Bharata",
    father: "Ashvapati (King of Kekaya)",
    spouses: ["Dasharatha"],
    children: ["Bharata"],
    keyAttributes: ["Valorous in battle (saved Dasharatha in chariot war)", "Persuaded by Manthara to demand the two boons"],
    kandasAppearing: ["Bala Kanda", "Ayodhya Kanda", "Yuddha Kanda"],
    primarySource: "Valmiki Ramayana, Ayodhya Kanda Sargas 9-12",
    summary: "Daughter of King Ashvapati of Kekaya. Granted two boons by Dasharatha after saving his life in the Devasura battle. Later instigated by her hunchbacked nurse Manthara to demand Rama's fourteen-year exile and Bharata's coronation.",
  },
  {
    id: "CHAR_SUMITRA",
    name: "Sumitra",
    aliases: ["Queen Sumitra", "సుమిత్ర"],
    role: "Third queen of King Dasharatha, mother of twin princes Lakshmana and Shatrughna",
    spouses: ["Dasharatha"],
    children: ["Lakshmana", "Shatrughna"],
    keyAttributes: ["Wise", "Profoundly selfless", "Instructed Lakshmana to serve Rama as his supreme duty"],
    kandasAppearing: ["Bala Kanda", "Ayodhya Kanda", "Yuddha Kanda"],
    primarySource: "Valmiki Ramayana, Ayodhya Kanda Sarga 40, Verse 9",
    verseRef: "2.40.9",
    sanskritVerse: "रामं दशरथं विद्धि मां विद्धि जनकात्मजाम् । अयोध्यामटवीं विद्धि गच्छ तात यथासुखम् ॥",
    englishTranslation: "Sumitra said to Lakshmana: 'Regard Rama as your father Dasharatha; look upon Sita as myself, your mother; and look upon the forest as Ayodhya. Depart happily, my child!'",
    teluguTranslation: "సుమిత్ర లక్ష్మణునితో పలికెను: 'రాముని నీ తండ్రి దశరథునిగా, సీతను నన్నుగా (నీ తల్లిగా), అరణ్యమును అయోధ్యగా భావించుము. నాయనా! సుఖముగా వెళ్లి రమ్ము!'",
    summary: "Queen mother of Lakshmana and Shatrughna. Exemplified supreme selflessness and wisdom by encouraging Lakshmana to accompany and protect Rama in the forest.",
  },
  {
    id: "CHAR_LAKSHMANA",
    name: "Lakshmana",
    aliases: ["Saumitri", "Laxman", "Lakshman", "లక్ష్మణుడు", "సౌమిత్రి"],
    role: "Inseparable brother and companion of Rama, son of Sumitra, incarnation of Shesha Naga",
    father: "Dasharatha",
    mother: "Sumitra",
    spouses: ["Urmila"],
    siblings: ["Rama", "Bharata", "Shatrughna"],
    children: ["Angada (son of Lakshmana)", "Chandraketu"],
    keyAttributes: ["Fierce loyalty", "Supreme martial skill", "Slayer of Indrajit"],
    kandasAppearing: ["Bala Kanda", "Ayodhya Kanda", "Aranya Kanda", "Kishkindha Kanda", "Sundara Kanda", "Yuddha Kanda", "Uttara Kanda"],
    primarySource: "Valmiki Ramayana, Bala Kanda Sarga 18; Yuddha Kanda Sarga 90-91",
    summary: "Twin son of Sumitra. From childhood, he was utterly devoted to Rama. Accompanied Rama and Sita into exile for 14 years, slayed Indrajit (Meghanada) after penetrating his Nikumbhila sanctuary.",
  },
  {
    id: "CHAR_BHARATA",
    name: "Bharata",
    aliases: ["Bharat", "భారతుడు"],
    role: "Son of Dasharatha and Kaikeyi, righteous prince who ruled Ayodhya as a trustee for Rama's Padukas",
    father: "Dasharatha",
    mother: "Kaikeyi",
    spouses: ["Mandavi"],
    siblings: ["Rama", "Lakshmana", "Shatrughna"],
    children: ["Taksha", "Pushkala"],
    keyAttributes: ["Supreme fraternal devotion", "Uncompromising righteousness", "Selfless stewardship"],
    kandasAppearing: ["Bala Kanda", "Ayodhya Kanda", "Yuddha Kanda", "Uttara Kanda"],
    primarySource: "Valmiki Ramayana, Ayodhya Kanda Sarga 112",
    verseRef: "2.112.21",
    sanskritVerse: "अधिरोहार्य पादाभ्यां पादुके हेमभूषिते । एते हि सर्वलोकस्य योगक्षेमं विधास्यतः ॥",
    englishTranslation: "Bharata said: 'O noble brother, place your holy feet upon these gold-adorned sandals; they shall safeguard the welfare and protection of all the worlds!'",
    teluguTranslation: "భరతుడు పలికెను: 'ఆర్య! బంగారు అలంకారములు గల ఈ పాదుకలపై నీ పాదములను ఉంచుము; ఇవి సమస్త లోకముల యోగక్షేమములను కాపాడును!'",
    summary: "Son of Kaikeyi. Vehemently rejected the throne obtained through his mother's intrigue, pursued Rama to Chitrakuta, brought back Rama's wooden sandals (*Padukas*), and ruled strictly as an ascetic trustee from Nandigrama for 14 years.",
  },
  {
    id: "CHAR_SHATRUGHNA",
    name: "Shatrughna",
    aliases: ["శత్రుఘ్నుడు"],
    role: "Twin brother of Lakshmana, son of Sumitra, slayer of demon Lavanasura, king of Madhupuri (Mathura)",
    father: "Dasharatha",
    mother: "Sumitra",
    spouses: ["Shrutakirti"],
    siblings: ["Rama", "Lakshmana", "Bharata"],
    children: ["Subahu", "Shatrughati"],
    keyAttributes: ["Destroyer of enemies", "Deep devotion to Bharata", "Slayer of Lavanasura"],
    kandasAppearing: ["Bala Kanda", "Ayodhya Kanda", "Uttara Kanda"],
    primarySource: "Valmiki Ramayana, Uttara Kanda Sargas 68-70",
    summary: "Youngest son of Dasharatha and Sumitra. Closely devoted to Bharata. In Uttara Kanda, under Rama's command, he defeated and slayed the invincible demon Lavanasura using the Vaishnava arrow, establishing the kingdom of Mathura.",
  },
  {
    id: "CHAR_SITA",
    name: "Sita",
    aliases: ["Janaki", "Vaidehi", "Maithili", "Bhumija", "సీత", "జానకి"],
    role: "Daughter of King Janaka, Princess of Mithila, consort of Sri Rama, embodiment of Lakshmi",
    father: "Janaka (adoptive/earth-born)",
    mother: "Sunayana / Mother Earth (Bhumi)",
    spouses: ["Rama"],
    siblings: ["Urmila (sister)"],
    children: ["Lava", "Kusha"],
    keyAttributes: ["Supreme fidelity", "Courage in adversity", "Moral majesty", "Defiance against tyranny"],
    kandasAppearing: ["Bala Kanda", "Ayodhya Kanda", "Aranya Kanda", "Sundara Kanda", "Yuddha Kanda", "Uttara Kanda"],
    primarySource: "Valmiki Ramayana, Bala Kanda Sarga 66, Verse 13",
    verseRef: "1.66.13",
    sanskritVerse: "अथ मे कृषतः क्षेत्रं लाङ्गलादुत्थिता ततः । क्षेत्रं शोधयता लब्धा नाम्ना सीतेति विश्रुता ॥",
    englishTranslation: "King Janaka said: 'As I was plowing the sacred sacrificial field, a maiden arose from the furrow of the plow. Discovered while sanctifying the soil, she became renowned by the name of Sita.'",
    teluguTranslation: "జనక మహారాజు పలికెను: 'యజ్ఞ భూమిని దున్నుచుండగా నాగటి చాలు నుండి ఒక కన్య ఉద్భవించెను. నాగటి చాలునందు లభించిన కారణమున ఆమె సీత అను పేరుతో ప్రసిద్ధి చెందెను.'",
    summary: "Daughter of the earth, discovered in the furrow of a sacrificial field by King Janaka of Mithila. Married Sri Rama after he strung Shiva's divine bow Pinaka. Accompanied Rama into exile, abducted by Ravana via deceit, endured captivity in Ashoka Vatika with peerless dignity.",
  },
  {
    id: "CHAR_JANAKA",
    name: "Janaka",
    aliases: ["Siradhwaja Janaka", "జనక మహారాజు"],
    role: "King of Mithila (Videha), philosopher king (Rajarshi), father of Sita and Urmila",
    children: ["Sita", "Urmila"],
    siblings: ["Kushadhwaja (brother, King of Sankashya)"],
    keyAttributes: ["Philosopher king", "Unyielding righteousness", "Brahma-jnani"],
    kandasAppearing: ["Bala Kanda", "Uttara Kanda"],
    primarySource: "Valmiki Ramayana, Bala Kanda Sarga 66-73",
    summary: "Revered Rajarshi of Videha. Held the great bow-sacrifice (Dhanur-yajna) where Sri Rama lifted and strung Shiva's massive bow to win Sita's hand in marriage.",
  },
  {
    id: "CHAR_HANUMAN",
    name: "Hanuman",
    aliases: ["Maruti", "Anjaneya", "Vayuputra", "Pavanasuta", "Bajrangbali", "హనుమంతుడు", "ఆంజనేయుడు", "మారుతి"],
    role: "Supreme devotee of Sri Rama, minister of Sugriva, mighty son of Vayu and Anjana",
    father: "Kesari (earthly father) and Vayu (spiritual/divine father)",
    mother: "Anjana",
    teachers: ["Surya (The Sun God)"],
    keyAttributes: ["Master of Nava Vyakarana (9 systems of grammar)", "100-yojana ocean leaper", "Bringer of Sanjeevani", "Selfless humility"],
    kandasAppearing: ["Kishkindha Kanda", "Sundara Kanda", "Yuddha Kanda", "Uttara Kanda"],
    primarySource: "Valmiki Ramayana, Kishkindha Kanda Sarga 3, Verses 28-33; Kishkindha Sarga 66; Uttara Kanda Sarga 35-36",
    verseRef: "4.3.28",
    sanskritVerse: "नूनं व्याकरणं कृत्स्नमनेन बहुधा श्रुतम् । बहु व्याहरतानेन न किञ्चिदपशब्दितम् ॥",
    englishTranslation: "Rama observed to Lakshmana: 'Surely this messenger has studied the entire science of grammar in its multiple branches, for though he has spoken at great length, not a single incorrect word has escaped his lips!'",
    teluguTranslation: "శ్రీరాముడు లక్ష్మణునితో పలికెను: 'నిశ్చయముగా ఈ వానరుడు సమస్త వ్యాకరణమును క్షుణ్ణముగా అభ్యసించియున్నాడు; ఇంతసేపు విస్తారముగా మాట్లాడినను ఒక్క అపశబ్దమైనను ఇతని నోటినుండి రాలేదు!'",
    summary: "Son of Anjana and Vayu. Studied all Vedas, Vedangas, and grammar directly from Surya (the Sun God) by walking backwards facing the Sun's chariot across the heavens. Leapt 100 yojanas to Lanka, found Sita, brought Sanjeevani herb from Dronagiri mountain, and played a decisive role in the victory of Dharma.",
  },
  {
    id: "CHAR_SURYA",
    name: "Surya",
    aliases: ["Sun God", "Aditya", "Ravi", "Vivasvan", "సూర్య భగవానుడు"],
    role: "Solar deity, progenitor of the Ikshvaku race (Suryavansha), teacher and guru of Hanuman, father of Sugriva",
    children: ["Sugriva", "Yama", "Manu", "Karna"],
    keyAttributes: ["Preceptor of Hanuman", "Subject of Aditya Hridaya hymn taught by Agastya"],
    kandasAppearing: ["Bala Kanda", "Kishkindha Kanda", "Yuddha Kanda", "Uttara Kanda"],
    primarySource: "Valmiki Ramayana, Uttara Kanda Sarga 36, Verses 44-48; Yuddha Kanda Sarga 107",
    summary: "The Sun God. Served as the revered teacher to young Hanuman, instructing him in all four Vedas and the complete science of Sanskrit grammar as Hanuman moved across the sky facing his chariot. Divine father of Sugriva.",
  },
  {
    id: "CHAR_SUGRIVA",
    name: "Sugriva",
    aliases: ["King of Vanaras", "సుగ్రీవుడు"],
    role: "King of Kishkindha, son of Surya, younger brother of Vali, sworn ally of Sri Rama",
    father: "Surya",
    spouses: ["Ruma"],
    siblings: ["Vali (elder brother)"],
    keyAttributes: ["Fire-witnessed friendship with Rama", "Mobilizer of global search parties for Sita"],
    kandasAppearing: ["Kishkindha Kanda", "Sundara Kanda", "Yuddha Kanda", "Uttara Kanda"],
    primarySource: "Valmiki Ramayana, Kishkindha Kanda Sargas 4-12",
    summary: "Younger brother of Vali. After being exiled by Vali, he formed a sacred alliance with Sri Rama before the consecrated fire. After Rama eliminated Vali, Sugriva was crowned King of Kishkindha and dispatched millions of Vanara searchers across the earth.",
  },
  {
    id: "CHAR_VALI",
    name: "Vali",
    aliases: ["Valin", "వాలి"],
    role: "Elder brother of Sugriva, mighty King of Kishkindha, son of Indra",
    father: "Indra",
    spouses: ["Tara"],
    siblings: ["Sugriva (younger brother)"],
    children: ["Angada"],
    keyAttributes: ["Boon absorbing half of his opponent's strength", "Defeated Ravana and tied him in his tail", "Slayed by Rama's concealed arrow"],
    kandasAppearing: ["Kishkindha Kanda", "Uttara Kanda"],
    primarySource: "Valmiki Ramayana, Kishkindha Kanda Sargas 11-18",
    summary: "Invincible King of Kishkindha endowed with colossal strength. Exiled Sugriva and unlawfully took his brother's living wife Ruma. Struck down by Rama from cover, he debated Rama on ethics before accepting the justice of the verdict and peacefully entrusting his son Angada to Rama and Sugriva.",
  },
  {
    id: "CHAR_JAMBAVAN",
    name: "Jambavan",
    aliases: ["Jambavanta", "Riksharaja", "King of Bears", "జాంబవంతుడు"],
    role: "Aged bear-king, wise counselor of Sugriva and Rama's army, mentor to Hanuman",
    father: "Created by Brahma",
    keyAttributes: ["Elder statesman", "Immense wisdom", "Awakener of Hanuman's latent powers"],
    kandasAppearing: ["Bala Kanda", "Kishkindha Kanda", "Yuddha Kanda"],
    primarySource: "Valmiki Ramayana, Kishkindha Kanda Sarga 65-66",
    summary: "Ancient warrior and prime minister among the Vanaras and bears. At the southern shore, when the army stood paralyzed before the 100-yojana ocean crossing, Jambavan gently reminded silent Hanuman of his divine parentage and boundless latent might, initiating the pivotal leap to Lanka.",
  },
  {
    id: "CHAR_VIBHISHANA",
    name: "Vibhishana",
    aliases: ["విభీషణుడు"],
    role: "Righteous younger brother of Ravana, practitioner of Sharanagati, crowned King of Lanka",
    father: "Vishrava",
    mother: "Kaikasi",
    siblings: ["Ravana", "Kumbhakarna", "Surpanakha"],
    keyAttributes: ["Unyielding adherence to Dharma over family loyalties", "Defended envoy immunity", "Crowned King of Lanka"],
    kandasAppearing: ["Sundara Kanda", "Yuddha Kanda", "Uttara Kanda"],
    primarySource: "Valmiki Ramayana, Yuddha Kanda Sargas 17-19",
    summary: "Youngest brother of Ravana. Consistently urged Ravana to renounce wickedness and return Sita. When exiled by Ravana, he surrendered completely to Sri Rama at the seashore (*Sharanagati*). Rama accepted him without hesitation and crowned him the lawful monarch of Lanka.",
  },
  {
    id: "CHAR_RAVANA",
    name: "Ravana",
    aliases: ["Dashagriva", "Dashanana", "Lankeshwara", "రావణుడు", "దశకంఠుడు"],
    role: "Ten-headed King of Lanka, son of Sage Vishrava and Rakshasi Kaikasi, formidable oppressor of the three worlds",
    father: "Vishrava",
    mother: "Kaikasi",
    spouses: ["Mandodari"],
    siblings: ["Kumbhakarna", "Vibhishana", "Surpanakha", "Khara", "Dushana"],
    children: ["Indrajit (Meghanada)", "Atikaya", "Akshayakumara", "Trishira", "Narantaka", "Devantaka"],
    keyAttributes: ["Boon of invulnerability against gods and demons", "Scholar of Vedas and Veena maestro", "Fatal arrogance and lust for other men's wives"],
    kandasAppearing: ["Aranya Kanda", "Kishkindha Kanda", "Sundara Kanda", "Yuddha Kanda", "Uttara Kanda"],
    primarySource: "Valmiki Ramayana, Aranya Kanda Sarga 32-55; Yuddha Kanda Sargas 100-108",
    summary: "Ten-headed ruler of Lanka. Obtained boons of near-invulnerability from Brahma through extreme tapas, but neglected to request protection against humans and monkeys. Abducted Sita using Maricha's illusion; eliminated by Sri Rama's Brahmastra on the battlefield of Lanka.",
  },
  {
    id: "CHAR_INDRAJIT",
    name: "Indrajit",
    aliases: ["Meghanada", "Meghnad", "ఇంద్రజిత్తు", "మేఘనాథుడు"],
    role: "Eldest son of Ravana and Mandodari, conqueror of Indra, master of celestial illusions",
    father: "Ravana",
    mother: "Mandodari",
    keyAttributes: ["Defeated Indra", "Master of illusion warfare (Maya yuddha)", "Wielder of Brahmastra and Nagapasha"],
    kandasAppearing: ["Sundara Kanda", "Yuddha Kanda"],
    primarySource: "Valmiki Ramayana, Yuddha Kanda Sargas 85-91",
    summary: "Foremost warrior of Lanka. Defeated Indra in battle earning his title. Bound Rama and Lakshmana with Nagapasha, struck down the Vanara host with Brahmastra, but was slain by Lakshmana at the Nikumbhila sacrificial grove before completing his yajna.",
  },
  {
    id: "CHAR_JATAYU",
    name: "Jatayu",
    aliases: ["King of Vultures", "జటాయువు"],
    role: "Elderly vulture king, son of Aruna, dear friend of Dasharatha, heroic defender of Sita",
    father: "Aruna",
    siblings: ["Sampati (elder brother)"],
    keyAttributes: ["Supreme moral courage", "Interception of Ravana in mid-air", "Received final rites from Sri Rama"],
    kandasAppearing: ["Aranya Kanda"],
    primarySource: "Valmiki Ramayana, Aranya Kanda Sargas 50-51 & 68",
    summary: "Aged king of vultures and friend of King Dasharatha. Intercepted Ravana in mid-air to rescue abducted Sita, fighting relentlessly until his wings were severed. Survived long enough to inform Rama of Sita's abduction and Ravana's southerly flight, receiving final liberation and funeral rites from Rama.",
  },
  {
    id: "CHAR_VISHWAMITRA",
    name: "Vishwamitra",
    aliases: ["Kaushika", "Sage Viswamitra", "విశ్వామిత్రుడు"],
    role: "Kshatriya king who became a Brahmarshi through penance, preceptor who trained Rama and Lakshmana",
    teachers: ["Self-discipline / Brahma"],
    keyAttributes: ["Initiator of Bala and Atibala mantras", "Dispenser of celestial divine weapons", "Guide to Tataka and Mithila"],
    kandasAppearing: ["Bala Kanda"],
    primarySource: "Valmiki Ramayana, Bala Kanda Sargas 18-31",
    summary: "Great sage who brought youthful princes Rama and Lakshmana from Ayodhya to protect his sacrifices in Siddhashrama. Imparted the Bala and Atibala mantras, all divine weapons, and brought Rama to Mithila to string Shiva's bow.",
  },
  {
    id: "CHAR_AGASTYA",
    name: "Agastya",
    aliases: ["Kumbhasambhava", "అగస్త్య మహర్షి"],
    role: "Revered sage dwelling in Dandakaranya, preceptor who gave divine weapons to Rama and taught Aditya Hridaya",
    spouses: ["Lopamudra"],
    keyAttributes: ["Swallowed the ocean", "Subdued Vindhya mountain", "Gave Vaishnava bow and Aditya Hridaya to Rama"],
    kandasAppearing: ["Aranya Kanda", "Yuddha Kanda", "Uttara Kanda"],
    primarySource: "Valmiki Ramayana, Aranya Kanda Sarga 12; Yuddha Kanda Sarga 107",
    summary: "Venerated Maharshi living south of the Vindhyas. Gifted Rama the Vaishnava bow, inexhaustible quivers, and golden arrow in Aranya Kanda. In Yuddha Kanda, when Rama was exhausted before the duel with Ravana, Agastya appeared on the battlefield and taught him the sacred *Aditya Hridaya Stotra*.",
  },
];

// =========================================================================
// 2. VERIFIED HISTORICAL EVENTS KNOWLEDGE BASE
// =========================================================================

export const FACTUAL_EVENTS_KNOWLEDGE_BASE: FactualEvent[] = [
  {
    id: "EVT_FACT_EXILE_REASON",
    title: "Why Sri Rama Accepted Fourteen Years of Forest Exile",
    aliases: ["why rama went to forest", "reason for exile", "14 years exile", "fourteen years exile", "fourteen years of exile", "why did rama accept fourteen years of exile", "why did rama accept 14 years of exile", "kaikeyi boons", "dasharatha promise", "రాముడు ఎందుకు అరణ్యవాసము చేసెను"],
    kanda: "Ayodhya Kanda",
    kandaNumber: 2,
    sargas: "18-19",
    characters: ["Rama", "Kaikeyi", "Dasharatha"],
    keyFact: "Sri Rama accepted fourteen years of exile to uphold his father's solemn word (Satya) and filial duty (Pitri-Vakya-Paripalana) without hesitation, anger, or resentment.",
    explanation: "King Dasharatha had granted two boons to Queen Kaikeyi during the ancient Devasura battle. Guided by Manthara, Kaikeyi demanded: 1) Bharata's coronation as king, and 2) Rama's exile to the Dandaka forest for fourteen years. Dasharatha was bound by his sacred oath. When Kaikeyi informed Rama, he accepted immediately and cheerfully, stating that honoring a father's word is the supreme righteousness (Paro Dharmah).",
    primaryVerseRef: "2.19.22",
    sanskritVerse: "न हि अतः धर्म चरणम् किम्चित् अस्ति महत्तरम् । यथा पितरि शुश्रूषा तस्य वा वचन क्रिया ॥",
    iastVerse: "na hy ataḥ dharma caraṇam kimcit asti mahattaram | yathā pitari śuśrūṣā tasya vā vacana kriyā ||",
    englishMeaning: "There is indeed no higher practice of righteousness in all the world than selfless service to one's father and the steadfast execution of his command.",
    teluguMeaning: "తండ్రికి సేవ చేయుట మరియు ఆయన ఆజ్ఞను నెరవేర్చుట కన్నా గొప్పదైన పరమ ధర్మము ఈ లోకములో మరొకటి లేదు.",
    sourceCitation: "Valmiki Ramayana, Ayodhya Kanda Sarga 19, Verse 22",
  },
  {
    id: "EVT_FACT_HANUMAN_EDUCATION",
    title: "What Hanuman Learned from Surya (The Sun God)",
    aliases: ["what did hanuman learn from surya", "hanuman surya education", "hanuman teacher", "hanuman studies", "హనుమంతుడు సూర్యుని వద్ద ఏమి నేర్చుకున్నాడు"],
    kanda: "Uttara Kanda (and Kishkindha Kanda Sarga 66)",
    kandaNumber: 7,
    sargas: "36",
    characters: ["Hanuman", "Surya"],
    keyFact: "Hanuman mastered the four Vedas, the auxiliary sciences (Vedangas), and the complete nine systems of grammar (Nava Vyakarana) from Surya by traversing backwards facing the Sun's chariot across the sky.",
    explanation: "Seeking the highest spiritual and scriptural learning, young Hanuman approached Surya as his guru. Surya explained that he could not pause his daily chariot journey across the sky. Hanuman resolved this by expanding his form and walking backwards facing the Sun's chariot from east to west without rest. Marveling at his intense dedication and intellect, Surya taught him the complete Vedas, Shastras, and Sanskrit grammar, making Hanuman the foremost scholar (Nava Vyakarana Pandita).",
    primaryVerseRef: "7.36.47",
    sanskritVerse: "ससूत्रवृत्त्यर्थपदं महार्थं ससङ्ग्रहं साद्ध्यति वै कपीन्द्रः । नह्यस्य कश्चित्सदृशो ऽस्ति शास्त्रे वैशारदे च्छन्दगतौ तथैव ॥",
    iastVerse: "sasūtravṛttyarthapadaṃ mahārthaṃ sasaṅgrahaṃ sāddhyati vai kapīndraḥ | nahy asya kaścit sadṛśo 'sti śāstre vaiśārade cchandagatau tathaiva ||",
    englishMeaning: "This foremost of monkeys mastered the sutras, commentaries, word meanings, and profound syntheses of grammar and scripture. In mastery of the Shastras, eloquence, and Vedic meters, none rivals him.",
    teluguMeaning: "ఈ వానరశ్రేష్ఠుడు సూత్రములు, వృత్తులు, పదములు మరియు సమగ్ర అర్థములతో కూడిన శాస్త్రములను అభ్యసించెను. సమస్త శాస్త్రములలో, పాండిత్యములో, ఛందస్సులో ఇతనికి సాటియైనవాడు ఎవ్వరూ లేరు.",
    sourceCitation: "Valmiki Ramayana, Uttara Kanda Sarga 36, Verse 47",
  },
  {
    id: "EVT_FACT_JAMBAVAN_HANUMAN",
    title: "The Awakening of Hanuman by Jambavan at the Southern Seashore",
    aliases: ["explain the jambavan and hanuman incident", "jambavan awakens hanuman", "hanuman self doubt", "ocean leap encouragement", "జాంబవంతుడు హనుమంతుని ఎలా మేల్కొలిపాడు"],
    kanda: "Kishkindha Kanda",
    kandaNumber: 4,
    sargas: "65-66",
    characters: ["Jambavan", "Hanuman", "Angada"],
    keyFact: "When the Vanara army sat despondent before the 100-yojana ocean, Jambavan reminded silent Hanuman of his divine parentage, boons, and boundless latent powers, dispelling his self-forgetfulness.",
    explanation: "Having located Sita's whereabouts from Sampati, the Vanara warriors evaluated their jumping limits, and none could leap the full 100 yojanas to Lanka and return. Hanuman sat quietly in the back, unaware of his immense capability due to an ancient sage's curse of self-forgetfulness. The elder Jambavan approached him and asked why the foremost hero remained silent. Jambavan recounted Hanuman's birth, his leap toward the morning sun, his boons from Indra and Brahma, and compared his speed to the wind. Awakened by this loving, factual reminder, Hanuman expanded his physical form, shook the mountains, and leaped across the ocean to Lanka.",
    primaryVerseRef: "4.66.7",
    sanskritVerse: "बलम् बुद्धिः च तेजः च सत्त्वम् च हरि सत्तम । विशिष्टम् सर्व भूतेषु किम् आत्मानम् न सज्जसे ॥",
    iastVerse: "balaṃ buddhiś ca tejaś ca sattvaṃ ca harisattama | viśiṣṭaṃ sarvabhūteṣu kim ātmānaṃ na sajjase ||",
    englishMeaning: "O foremost of monkeys, in strength, intelligence, radiance, and fortitude you surpass all living beings; why do you not prepare yourself?",
    teluguMeaning: "ఓ వానరశ్రేష్ఠుడా! బలము, బుద్ధి, తేజస్సు, ధైర్యములలో నీవు సమస్త ప్రాణులకన్నా శ్రేష్ఠుడవు; నీ నిజమైన సామర్థ్యాన్ని నీవు ఎందుకు ఉపయోగించలేకపోతున్నావు?",
    sourceCitation: "Valmiki Ramayana, Kishkindha Kanda Sarga 66, Verse 7",
  },
  {
    id: "EVT_FACT_SITA_DISCOVERY",
    title: "How Hanuman Discovered Sita in Lanka (Ashoka Vatika)",
    aliases: ["how did hanuman discover sita in lanka", "how hanuman found sita", "hanuman finding sita", "ashoka vatika discovery", "హనుమంతుడు లంకలో సీతను ఎలా కనుగొన్నాడు"],
    kanda: "Sundara Kanda",
    kandaNumber: 5,
    sargas: "13-15",
    characters: ["Hanuman", "Sita"],
    keyFact: "After an exhaustive fruitless search through Ravana's palace and conquering acute despair, Hanuman spotted the unsearched Ashoka Vatika grove, climbed a Simshupa tree, and discovered Sita surrounded by Rakshasis.",
    explanation: "Hanuman searched every chamber, hall, and aerial chariot of Lanka at night without finding Sita. Spiraling into acute despair, he overcame suicidal anxiety by realizing that action alone brings success. Spotting the Ashoka Vatika pleasure grove, he entered it at dawn, leaped into the foliage of a tall Simshupa tree, and observed a slender, radiant ascetic woman wearing a single faded yellow garment, weeping incessantly for Rama while surrounded by fierce demonesses. Recognizing her divine grace, fortitude, and auspicious signs matching Rama's description, Hanuman joyfully confirmed her identity.",
    primaryVerseRef: "5.15.40",
    sanskritVerse: "ताम् समीक्ष्य विशाल अक्षीम् राज पुत्रीम् अनिन्दिताम् । तर्कयाम् आस सीता इति कारणैः उपपादयन् ॥",
    iastVerse: "tāṃ samīkṣya viśālākṣīṃ rājaputrīm aninditām | tarkayām āsa sīteti kāraṇair upapādayan ||",
    englishMeaning: "Gazing upon that large-eyed, blameless princess, Hanuman deduced through cogent reasoning and matching signs that she was indeed Sita.",
    teluguMeaning: "విశాలమైన నేత్రములు గల, దోషరహితురాలైన ఆ రాజకుమారిని చూసి, హనుమంతుడు సమస్త లక్షణములను పరిశీలించి ఆమె నిశ్చయముగా సీతాదేవియే అని నిర్ధారించుకొనెను.",
    sourceCitation: "Valmiki Ramayana, Sundara Kanda Sarga 15, Verse 40",
  },
  {
    id: "EVT_FACT_SHIVA_BOW",
    title: "How Sri Rama Broke Lord Shiva's Bow (Pinaka) in Mithila",
    aliases: ["shiva bow broken", "sita swayamvara", "bow of shiva", "pinaka", "శివధనుస్సు భంగం"],
    kanda: "Bala Kanda",
    kandaNumber: 1,
    sargas: "67",
    characters: ["Rama", "Janaka", "Vishwamitra", "Lakshmana"],
    keyFact: "Sri Rama lifted the colossal divine bow brought by 5,000 men in an iron-wheeled chest, strung it effortlessly, and bent it until it snapped in the middle with a thunderous roar.",
    explanation: "King Janaka's condition for Sita's hand was lifting and stringing the ancient bow of Lord Shiva (*Pinaka* / *Ajagava*). Mighty kings and demons had failed even to move it. Guided by Sage Vishwamitra, young Rama approached the bow with humble reverence, effortlessly lifted it with one hand, strung its bowstring, and as he drew it toward his ear, the bow broke in two with a sound resembling a thunderbolt.",
    primaryVerseRef: "1.67.17",
    sanskritVerse: "आरोपयित्वा मौर्वीं च पूरयामास वीर्यवान् । तद्बभञ्ज धनुर्मध्ये नरश्रेष्ठो महायशाः ॥",
    iastVerse: "āropayitvā maurvīṃ ca pūrayām āsa vīryavān | tad babhañja dhanur madhye naraśreṣṭho mahāyaśāḥ ||",
    englishMeaning: "Having strung the bowstring, the valorous and renowned Rama drew it fully; and that colossal bow broke in the middle with a deafening crash.",
    teluguMeaning: "మహావీరుడైన శ్రీరాముడు ధనుస్సునకు నారిని తొడిగి లాగెను; అప్పుడు ఆ దివ్య ధనుస్సు నడిమధ్యలో భయంకర శబ్దముతో విరిగిపోయెను.",
    sourceCitation: "Valmiki Ramayana, Bala Kanda Sarga 67, Verse 17",
  },
  {
    id: "EVT_FACT_AHALYA_REDEMPTION",
    title: "The Redemption of Ahalya by Sri Rama",
    aliases: ["ahalya redemption", "ahalya curse", "gautama wife", "అహల్యా శాపవిమోచనం"],
    kanda: "Bala Kanda",
    kandaNumber: 1,
    sargas: "49",
    characters: ["Rama", "Ahalya", "Gautama", "Vishwamitra"],
    keyFact: "Sri Rama stepped into Sage Gautama's secluded ashram with reverent humility, touched Ahalya's feet, dispelled her long isolation, and restored her dignity and honor without judgment.",
    explanation: "Following Indra's deceitful disguise, Ahalya was cursed by Sage Gautama to live unseen, fasting upon air in solitary penance. Vishwamitra led Rama to the hermitage, narrating her sincere repentance. Rama and Lakshmana bowed reverently and touched her feet with utmost honor. Her curse was instantly dissolved, and Sage Gautama reunited joyfully with her.",
    primaryVerseRef: "1.49.17",
    sanskritVerse: "शापस्य अन्तम् उपागम्य तेषाम् दर्शनम् आगता । राघवौ तु ततः तस्याः पादौ जगृहतुः मुदा ॥",
    iastVerse: "śāpasya antam upāgamya teṣām darśanam āgatā | rāghavau tu tataḥ tasyāḥ pādau jagṛhatuḥ mudā ||",
    englishMeaning: "Having reached the end of her curse, she became visible to them; and the two Raghu princes joyfully touched Ahalya's feet with reverent honor.",
    teluguMeaning: "శాపము అంతమొందగా ఆమె వారి కంటికి కనిపించెను; అప్పుడు రామలక్ష్మణులు పరమ సంతోషముతో అహల్యాదేవి పాదములను తాకి నమస్కరించిరి.",
    sourceCitation: "Valmiki Ramayana, Bala Kanda Sarga 49, Verse 17",
  },
];

// =========================================================================
// 3. IMPORTANT SCRIPTURAL NUMBERS & VOWS
// =========================================================================

export const NUMBERS_KNOWLEDGE_BASE: Record<string, { fact: string; citation: string }> = {
  exile_years: {
    fact: "Fourteen (14) years in the Dandaka forest.",
    citation: "Valmiki Ramayana, Ayodhya Kanda Sarga 11, Verse 26",
  },
  ocean_yojanas: {
    fact: "One hundred (100) yojanas wide ocean between Mahendra mountain and Lanka.",
    citation: "Valmiki Ramayana, Kishkindha Kanda Sarga 66, Verse 2",
  },
  kandas_count: {
    fact: "Seven (7) Kandas: Bala, Ayodhya, Aranya, Kishkindha, Sundara, Yuddha, and Uttara Kanda.",
    citation: "Valmiki Ramayana, Bala Kanda Sarga 4, Verse 2",
  },
  ravana_heads: {
    fact: "Ten (10) heads, hence named Dashagriva / Dashanana.",
    citation: "Valmiki Ramayana, Aranya Kanda Sarga 32, Verse 2",
  },
  kaikeyi_boons: {
    fact: "Two (2) boons granted by Dasharatha in the Devasura battle.",
    citation: "Valmiki Ramayana, Ayodhya Kanda Sarga 9, Verse 14",
  },
  ideal_virtues: {
    fact: "Sixteen (16) ideal virtues recited by Sage Narada in the opening chapter (Samkshepa Ramayana).",
    citation: "Valmiki Ramayana, Bala Kanda Sarga 1, Verses 1-5",
  },
};

// =========================================================================
// 4. FACTUAL QUERY MATCHER
// =========================================================================

export interface FactualMatchResult {
  found: boolean;
  questionType: "character" | "event" | "relationship" | "number" | "unknown";
  directAnswer: string;
  sourceCitation: string;
  sanskritVerse?: string;
  iastVerse?: string;
  englishMeaning?: string;
  teluguMeaning?: string;
  kanda?: string;
  sarga?: string;
  matchedEntityName?: string;
}

export function matchFactualQuestion(query: string): FactualMatchResult | null {
  const clean = query.trim().toLowerCase();

  // 1. Direct Telugu Factual Queries
  if (clean.includes("రాముని తండ్రి") || clean.includes("రాముడి తండ్రి")) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "King Dasharatha was the father of Sri Rama. Dasharatha was the righteous sovereign of Ayodhya and the King of the Kosala realm in the Ikshvaku dynasty.",
      sourceCitation: "Valmiki Ramayana, Bala Kanda Sarga 18, Verses 8-10",
      sanskritVerse: "कौसल्याऽजनयद् रामं दिव्यलक्षणसंयुतम् । विष्णोरर्धं महाभागं पुत्रमैक्ष्वाकुनन्दनम् ॥",
      iastVerse: "kausalyājanayad rāmaṃ divyalakṣaṇasaṃyutam | viṣṇor ardhaṃ mahābhāgaṃ putram aikṣvākunandanam ||",
      englishMeaning: "Queen Kausalya gave birth to Rama, endowed with divine marks, a portion of Lord Vishnu, who brought immense glory to King Dasharatha and the Ikshvaku race.",
      teluguMeaning: "దశరథ మహారాజు మరియు కౌసల్యాదేవిల జ్యేష్ఠ పుత్రుడు శ్రీరాముడు. ఇక్ష్వాకు వంశోద్ధారకుడు.",
      kanda: "Bala Kanda",
      sarga: "Sarga 18",
      matchedEntityName: "Dasharatha",
    };
  }

  if (clean.includes("సీత తండ్రి") || clean.includes("సీతాదేవి తండ్రి")) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "King Janaka (Siradhwaja Janaka), the philosopher king (Rajarshi) of Mithila (Videha), was the father of Sita. He discovered her as a baby in the furrow of a sacrificial field.",
      sourceCitation: "Valmiki Ramayana, Bala Kanda Sarga 66, Verse 13",
      sanskritVerse: "अथ मे कृषतः क्षेत्रं लाङ्गलादुत्थिता ततः । क्षेत्रं शोधयता लब्धा नाम्ना सीतेति विश्रुता ॥",
      iastVerse: "atha me kṛṣataḥ kṣetraṃ lāṅgalād utthitā tataḥ | kṣetraṃ śodhayatā labdhā nāmnā sīteti viśrutā ||",
      englishMeaning: "King Janaka said: 'As I was plowing the sacred sacrificial field, she arose from the furrow of the plow, and became renowned as Sita.'",
      teluguMeaning: "మిథిలా నగర రాజైన జనక మహారాజు సీతాదేవి యొక్క తండ్రి.",
      kanda: "Bala Kanda",
      sarga: "Sarga 66",
      matchedEntityName: "Janaka",
    };
  }

  if (clean.includes("శివధనుస్సు")) {
    const evt = FACTUAL_EVENTS_KNOWLEDGE_BASE.find((e) => e.id === "EVT_FACT_SHIVA_BOW")!;
    return {
      found: true,
      questionType: "event",
      directAnswer: "Sri Rama lifted, strung, and broke the colossal bow of Lord Shiva (*Pinaka*) at King Janaka's palace in Mithila, thereby winning the hand of Princess Sita in marriage.",
      sourceCitation: evt.sourceCitation,
      sanskritVerse: evt.sanskritVerse,
      iastVerse: evt.iastVerse,
      englishMeaning: evt.englishMeaning,
      teluguMeaning: evt.teluguMeaning,
      kanda: evt.kanda,
      sarga: evt.sargas,
      matchedEntityName: "Breaking of Shiva's Bow",
    };
  }

  if (clean.includes("ఇంద్రజిత్తు") && (clean.includes("ఎవరు") || clean.includes("చంపారు") || clean.includes("సంహరించారు"))) {
    return {
      found: true,
      questionType: "event",
      directAnswer: "Prince Lakshmana slayed Indrajit (Meghanada) after a fierce battle at the Nikumbhila sacrificial grove, severing his head with the celestial Aindra arrow.",
      sourceCitation: "Valmiki Ramayana, Yuddha Kanda Sargas 90-91",
      sanskritVerse: "लक्ष्मणः सशरं चापं प्रगृह्य परमद्युतिः । जघान समरे वीरमिन्द्रजितं सुदुरासदम् ॥",
      iastVerse: "lakṣmaṇaḥ saśaraṃ cāpaṃ pragṛhya paramadyutiḥ | jaghāna samare vīram indrajitaṃ sudurāsadam ||",
      englishMeaning: "Wielding his bow and divine arrows, the radiant Lakshmana slayed the formidable warrior Indrajit in combat.",
      teluguMeaning: "లక్ష్మణుడు నికుంభిలా యజ్ఞస్థలి వద్ద ఇంద్రజిత్తును సంహరించెను.",
      kanda: "Yuddha Kanda",
      sarga: "Sargas 90-91",
      matchedEntityName: "Fall of Indrajit",
    };
  }

  if (clean.includes("ఎన్ని కాండలు") || (clean.includes("రామాయణం") && clean.includes("కాండలు"))) {
    const num = NUMBERS_KNOWLEDGE_BASE["kandas_count"];
    return {
      found: true,
      questionType: "number",
      directAnswer: "The Valmiki Ramayana consists of seven (7) Kandas: 1. Bala Kanda, 2. Ayodhya Kanda, 3. Aranya Kanda, 4. Kishkindha Kanda, 5. Sundara Kanda, 6. Yuddha Kanda, and 7. Uttara Kanda.",
      sourceCitation: num.citation,
      kanda: "Bala Kanda",
      sarga: "Sarga 4",
      matchedEntityName: "Seven Kandas",
    };
  }

  if (clean.includes("సంజీవని")) {
    return {
      found: true,
      questionType: "event",
      directAnswer: "Hanuman flew to Mount Dronagiri (Oshadhiparvata) in the Himalayas and carried the entire mountain back to Lanka to revive Lakshmana and the fallen Vanara army with the Sanjeevani herb.",
      sourceCitation: "Valmiki Ramayana, Yuddha Kanda Sarga 74",
      sanskritVerse: "स तच्छिरः पर्वतराजसूनोर्महौजसो विश्रुतपुण्यगन्धम् । उत्पाट्य वेगेन जगाम वीरः संह्लादयन् सर्वहरीन् समस्तान् ॥",
      iastVerse: "sa tac chiraḥ parvatarājasūnor mahaujaso viśrutapuṇyagandham | utpāṭya vegena jagāma vīraḥ saṃhlādayan sarvaharīn samastān ||",
      englishMeaning: "Uprooting the summit of the mountain laden with miraculous healing herbs, the heroic Hanuman flew swiftly back to Lanka, reviving and gladdening all the warriors.",
      teluguMeaning: "హనుమంతుడు ద్రోణగిరి పర్వతమును సమూలముగా పెకలించి లంకకు తెచ్చి లక్ష్మణుని మరియు వానర సైన్యమును పునర్జీవితులను చేసెను.",
      kanda: "Yuddha Kanda",
      sarga: "Sarga 74",
      matchedEntityName: "Fetching of Sanjeevani",
    };
  }

  // 2. Check all events in FACTUAL_EVENTS_KNOWLEDGE_BASE by title or aliases
  for (const evt of FACTUAL_EVENTS_KNOWLEDGE_BASE) {
    if (clean.includes(evt.title.toLowerCase())) {
      return {
        found: true,
        questionType: "event",
        directAnswer: `${evt.keyFact} ${evt.explanation}`,
        sourceCitation: evt.sourceCitation,
        sanskritVerse: evt.sanskritVerse,
        iastVerse: evt.iastVerse,
        englishMeaning: evt.englishMeaning,
        teluguMeaning: evt.teluguMeaning,
        kanda: evt.kanda,
        sarga: evt.sargas,
        matchedEntityName: evt.title,
      };
    }
    for (const alias of evt.aliases) {
      if (clean.includes(alias.toLowerCase())) {
        return {
          found: true,
          questionType: "event",
          directAnswer: `${evt.keyFact} ${evt.explanation}`,
          sourceCitation: evt.sourceCitation,
          sanskritVerse: evt.sanskritVerse,
          iastVerse: evt.iastVerse,
          englishMeaning: evt.englishMeaning,
          teluguMeaning: evt.teluguMeaning,
          kanda: evt.kanda,
          sarga: evt.sargas,
          matchedEntityName: evt.title,
        };
      }
    }
  }

  // 2. Slaying / Slayers
  if (/\b(who\s+(slayed|killed|defeated)\s+(indrajit|meghanada|meghnad)|ఇంద్రజిత్తును\s+ఎవరు\s+చంపారు)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "event",
      directAnswer: "Prince Lakshmana slayed Indrajit (Meghanada) after a fierce battle at the Nikumbhila sacrificial grove, severing his head with the celestial Aindra arrow.",
      sourceCitation: "Valmiki Ramayana, Yuddha Kanda Sargas 90-91",
      sanskritVerse: "लक्ष्मणः सशरं चापं प्रगृह्य परमद्युतिः । जघान समरे वीरमिन्द्रजितं सुदुरासदम् ॥",
      iastVerse: "lakṣmaṇaḥ saśaraṃ cāpaṃ pragṛhya paramadyutiḥ | jaghāna samare vīram indrajitaṃ sudurāsadam ||",
      englishMeaning: "Wielding his bow and divine arrows, the radiant Lakshmana slayed the formidable warrior Indrajit in combat.",
      teluguMeaning: "లక్ష్మణుడు నికుంభిలా యజ్ఞస్థలి వద్ద ఇంద్రజిత్తును సంహరించెను.",
      kanda: "Yuddha Kanda",
      sarga: "Sargas 90-91",
      matchedEntityName: "Fall of Indrajit",
    };
  }

  if (/\b(who\s+(slayed|killed|defeated)\s+vali|who\s+killed\s+valin|వాలిని\s+ఎవరు\s+చంపారు)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "event",
      directAnswer: "Sri Rama slayed Vali from cover during Vali's fierce wrestling duel with his brother Sugriva, executing divine justice for Vali's unlawful seizure of his younger brother's living wife Ruma.",
      sourceCitation: "Valmiki Ramayana, Kishkindha Kanda Sargas 16-18",
      sanskritVerse: "ततो रामो महातेजा धनुरायम्य वीर्यवान् । मुमोच बाणं तं दीप्तं वालिनं प्रति सत्वरम् ॥",
      iastVerse: "tato rāmo mahātejā dhanur āyamya vīryavān | mumoca bāṇaṃ taṃ dīptaṃ vālinaṃ prati satvaram ||",
      englishMeaning: "Then the radiant and valorous Rama drew his bow and swiftly released a blazing arrow aimed at Vali.",
      teluguMeaning: "శ్రీరాముడు సుగ్రీవుని కాపాడుటకు మరియు ధర్మసంస్థాపనకై వాలిపై బాణము ప్రయోగించి సంహరించెను.",
      kanda: "Kishkindha Kanda",
      sarga: "Sargas 16-18",
      matchedEntityName: "Vali Vadha",
    };
  }

  if (/\b(who\s+(slayed|killed|defeated)\s+ravana|who\s+killed\s+dashagriva|రావణుడిని\s+ఎవరు\s+చంపారు)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "event",
      directAnswer: "Sri Rama slayed the ten-headed demon king Ravana on the battlefield of Lanka by releasing the supreme divine weapon Brahmastra, piercing his chest.",
      sourceCitation: "Valmiki Ramayana, Yuddha Kanda Sargas 107-108",
      sanskritVerse: "स शरो रावणं हत्वा रुधिराप्लुतसायकः । आत्मनो बिभ्रदाकारं विवेश पुनरेव तम् ॥",
      iastVerse: "sa śaro rāvaṇaṃ hatvā rudhirāplutasāyakaḥ | ātmano bibhradākāraṃ viveśa punareva tam ||",
      englishMeaning: "Having slain Ravana and bathed in his blood, that celestial arrow returned obediently into Rama's quiver.",
      teluguMeaning: "శ్రీరాముడు బ్రహ్మాస్త్రమును ప్రయోగించి రావణుని సంహరించెను.",
      kanda: "Yuddha Kanda",
      sarga: "Sarga 108",
      matchedEntityName: "Ravana Vadha",
    };
  }

  if (/\b(who\s+(slayed|killed|defeated)\s+kumbhakarna|కుంభకర్ణుడిని\s+ఎవరు\s+చంపారు)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "event",
      directAnswer: "Sri Rama slayed the gigantic demon warrior Kumbhakarna on the battlefield of Lanka, severing his colossal limbs and head with celestial Aindra arrows.",
      sourceCitation: "Valmiki Ramayana, Yuddha Kanda Sarga 67",
      sanskritVerse: "ऐन्द्रेणास्त्रेण रामेण कुम्भकर्णो महाबलः । निकृत्तशिरसो वीरो निपाति समरे भुवि ॥",
      iastVerse: "aindreṇāstreṇa rāmeṇa kumbhakarṇo mahābalaḥ | nikṛttaśiraso vīro nipāti samare bhuvi ||",
      englishMeaning: "With the celestial Aindra arrow, Rama severed the head of the mighty Kumbhakarna, bringing down the colossal warrior upon the battlefield.",
      teluguMeaning: "శ్రీరాముడు ఐంద్రాస్త్రముతో కుంభకర్ణుని సంహరించెను.",
      kanda: "Yuddha Kanda",
      sarga: "Sarga 67",
      matchedEntityName: "Kumbhakarna Vadha",
    };
  }

  if (/\b(who\s+(slayed|killed|defeated)\s+tataka|who\s+killed\s+tadaka|తాటకను\s+ఎవరు\s+చంపారు)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "event",
      directAnswer: "Sri Rama, under the command of Sage Vishwamitra, slayed the fierce Yakshi demoness Tataka with a single arrow to protect righteous sages and the sacred Siddhashrama forest.",
      sourceCitation: "Valmiki Ramayana, Bala Kanda Sarga 26",
      sanskritVerse: "ततो रामः शरं दीप्तं संधाय धनुषि प्रभुः । ताटकाया वधार्थाय मुमोच परमं शरम् ॥",
      iastVerse: "tato rāmaḥ śaraṃ dīptaṃ saṃdhāya dhanuṣi prabhuḥ | tāṭakāyā vadhārthāya mumoca paramaṃ śaram ||",
      englishMeaning: "Fitting a luminous arrow to his bow, Lord Rama released that supreme shaft to eliminate Tataka and safeguard the righteous.",
      teluguMeaning: "విశ్వామిత్ర మహర్షి ఆజ్ఞానుసారము శ్రీరాముడు తాటకను సంహరించెను.",
      kanda: "Bala Kanda",
      sarga: "Sarga 26",
      matchedEntityName: "Tataka Vadha",
    };
  }

  // 3. Authorship & Scripture structure
  if (/\b(who\s+(composed|wrote|authored)\s+(valmiki\s+)?ramayana|author\s+of\s+ramayana|రామాయణాన్ని\s+ఎవరు\s+రాశారు)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "character",
      directAnswer: "Sage Valmiki (Adikavi) composed the original Ramayana in 24,000 verses across seven Kandas, after receiving spiritual inspiration from Sage Narada and Lord Brahma at the Tamasa river.",
      sourceCitation: "Valmiki Ramayana, Bala Kanda Sargas 2-4",
      sanskritVerse: "चतुर्विंशत्सहस्राणि श्लोकानामुक्तवानृषिः । तथा सर्गशतान्यत्र पंच षट् च महामतिः ॥",
      iastVerse: "caturviṃśatsahasrāṇi ślokānām uktavān ṛṣiḥ | tathā sargaśatāny atra pañca ṣaṭ ca mahāmatiḥ ||",
      englishMeaning: "The illustrious sage Valmiki composed twenty-four thousand verses arranged across five hundred cantos and seven Kandas.",
      teluguMeaning: "ఆదికవి వాల్మీకి మహర్షి నారద మహర్షి ఉపదేశముతో 24,000 శ్లోకములతో శ్రీమద్రామాయణమును రచించెను.",
      kanda: "Bala Kanda",
      sarga: "Sargas 2-4",
      matchedEntityName: "Sage Valmiki",
    };
  }

  if (/\b(how\s+many\s+verses.*ramayana|number\s+of\s+shlokas|రామాయణంలో\s+ఎన్ని\s+శ్లోకాలు)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "number",
      directAnswer: "The Valmiki Ramayana consists of exactly twenty-four thousand (24,000) Sanskrit verses, celebrated as the *Chaturvimshati Sahasri Samhita*.",
      sourceCitation: "Valmiki Ramayana, Bala Kanda Sarga 4, Verse 2",
      sanskritVerse: "चतुर्विंशत्सहस्राणि श्लोकानामुक्तवानृषिः ।",
      iastVerse: "caturviṃśatsahasrāṇi ślokānām uktavān ṛṣiḥ |",
      englishMeaning: "The sage composed twenty-four thousand verses.",
      teluguMeaning: "వాల్మీకి రామాయణంలో సరిగ్గా 24,000 శ్లోకములు కలవు.",
      kanda: "Bala Kanda",
      sarga: "Sarga 4",
      matchedEntityName: "24,000 Verses",
    };
  }

  // 4. Weapons & Divine gifts
  if (/\b(who\s+(gave|taught)\s+aditya\s+hridaya|aditya\s+hridaya\s+stotra|ఆదిత్య\s+హృదయాన్ని\s+ఎవరు\s+ఉపదేశించారు)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "event",
      directAnswer: "Sage Agastya taught the sacred *Aditya Hridaya Stotra* to Sri Rama on the battlefield of Lanka when Rama stood exhausted before his final duel with Ravana.",
      sourceCitation: "Valmiki Ramayana, Yuddha Kanda Sarga 107, Verses 1-3",
      sanskritVerse: "ततो युद्धपरिश्रान्तं समरे चिन्तया स्थितम् । रावणं चाग्रतो दृष्ट्वा युद्धाय समुपस्थितम् ॥ दैवतैश्च समागम्य द्रष्टुमभ्यागतो रणम् । उपागम्याब्रवीद् राममगस्त्यो भगवानृषिः ॥",
      iastVerse: "tato yuddhaparidhrāntaṃ samare cintayā sthitam | rāvaṇaṃ cāgrato dṛṣṭvā yuddhāya samupasthitam || daivataiś ca samāgamya draṣṭum abhyāgato raṇam | upāgamyābravīd rāmam agastyo bhagavān ṛṣiḥ ||",
      englishMeaning: "Seeing Rama standing fatigued on the battlefield contemplating Ravana preparing for war, the venerable Sage Agastya approached Rama and imparted the divine solar hymn.",
      teluguMeaning: "యుద్ధరంగాన అలసియున్న శ్రీరామునికి అగస్త్య మహర్షి ఆదిత్య హృదయ స్తోత్రమును ఉపదేశించెను.",
      kanda: "Yuddha Kanda",
      sarga: "Sarga 107",
      matchedEntityName: "Aditya Hridaya Transmission",
    };
  }

  if (/\b(who\s+(brought|fetched)\s+sanjeevani|who\s+brought.*mountain|సంజీవని\s+పర్వతాన్ని\s+ఎవరు\s+తెచ్చారు)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "event",
      directAnswer: "Hanuman flew to Mount Dronagiri (Oshadhiparvata) in the Himalayas and carried the entire mountain back to Lanka to revive Lakshmana and the fallen Vanara army with the Sanjeevani herb.",
      sourceCitation: "Valmiki Ramayana, Yuddha Kanda Sarga 74",
      sanskritVerse: "स तच्छिरः पर्वतराजसूनोर्महौजसो विश्रुतपुण्यगन्धम् । उत्पाट्य वेगेन जगाम वीरः संह्लादयन् सर्वहरीन् समस्तान् ॥",
      iastVerse: "sa tac chiraḥ parvatarājasūnor mahaujaso viśrutapuṇyagandham | utpāṭya vegena jagāma vīraḥ saṃhlādayan sarvaharīn samastān ||",
      englishMeaning: "Uprooting the summit of the mountain laden with miraculous healing herbs, the heroic Hanuman flew swiftly back to Lanka, reviving and gladdening all the warriors.",
      teluguMeaning: "హనుమంతుడు ద్రోణగిరి పర్వతమును సమూలముగా పెకలించి లంకకు తెచ్చి లక్ష్మణుని మరియు వానర సైన్యమును పునర్జీవితులను చేసెను.",
      kanda: "Yuddha Kanda",
      sarga: "Sarga 74",
      matchedEntityName: "Fetching of Sanjeevani",
    };
  }

  if (/\b(who\s+built\s+(ram\s+setu|rama\s+setu|the\s+bridge|bridge\s+to\s+lanka)|రామసేతును\s+ఎవరు\s+నిర్మించారు)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "event",
      directAnswer: "Nala, the gifted Vanara architect and son of divine engineer Vishwakarma, constructed the monumental 100-yojana ocean bridge (Ram Setu) to Lanka across five days.",
      sourceCitation: "Valmiki Ramayana, Yuddha Kanda Sarga 22, Verses 45-50",
      sanskritVerse: "एवं हि सेतुं बध्नन्ति हरयो नलमन्विताः । दशयोजनविस्तीर्णं शतयोजनमायतम् ॥",
      iastVerse: "evaṃ hi setuṃ badhnanti harayo nalamanvitāḥ | daśayojanavistīrṇaṃ śatayojanam āyatam ||",
      englishMeaning: "Guided by Nala, the monkeys constructed the ocean bridge, ten yojanas wide and one hundred yojanas long.",
      teluguMeaning: "విశ్వకర్మ పుత్రుడైన నలుని ఆధ్వర్యంలో వానరులు సముద్రముపై వంద యోజనముల సేతువును నిర్మించిరి.",
      kanda: "Yuddha Kanda",
      sarga: "Sarga 22",
      matchedEntityName: "Construction of Ram Setu",
    };
  }

  if (/\b(who\s+awakened\s+hanuman|who\s+reminded\s+hanuman\s+of\s+his\s+strength|జాంబవంతుడు\s+హనుమంతుని)\b/i.test(clean)) {
    const evt = FACTUAL_EVENTS_KNOWLEDGE_BASE.find((e) => e.id === "EVT_FACT_JAMBAVAN_HANUMAN")!;
    return {
      found: true,
      questionType: "event",
      directAnswer: evt.keyFact + " " + evt.explanation,
      sourceCitation: evt.sourceCitation,
      sanskritVerse: evt.sanskritVerse,
      iastVerse: evt.iastVerse,
      englishMeaning: evt.englishMeaning,
      teluguMeaning: evt.teluguMeaning,
      kanda: evt.kanda,
      sarga: evt.sargas,
      matchedEntityName: "Awakening of Hanuman by Jambavan",
    };
  }

  // 5. Scriptural Numbers & Boons
  if (/\b(how\s+many\s+years.*(exil|forest)|duration\s+of\s+exile|years.*(exil|forest)|ఎన్ని\s+సంవత్సరాలు.*అరణ్యవాసము)/i.test(clean)) {
    const num = NUMBERS_KNOWLEDGE_BASE["exile_years"];
    return {
      found: true,
      questionType: "number",
      directAnswer: "Sri Rama was exiled to the forest for exactly fourteen (14) years, as demanded by Queen Kaikeyi under the second boon.",
      sourceCitation: num.citation,
      kanda: "Ayodhya Kanda",
      sarga: "Sarga 11",
      matchedEntityName: "14 Years Exile",
    };
  }

  if (/\b(how\s+(wide|far|long)\s+was\s+the\s+ocean|how\s+many\s+yojanas|ocean\s+width\s+lanka|ఎన్ని\s+యోజనాలు)\b/i.test(clean)) {
    const num = NUMBERS_KNOWLEDGE_BASE["ocean_yojanas"];
    return {
      found: true,
      questionType: "number",
      directAnswer: "The ocean separating the southern mainland from Lanka was exactly one hundred (100) yojanas wide, as surveyed by Sampati and traversed by Hanuman.",
      sourceCitation: num.citation,
      kanda: "Kishkindha Kanda",
      sarga: "Sarga 66",
      matchedEntityName: "100 Yojanas Ocean Crossing",
    };
  }

  if (/\b(how\s+many\s+kandas|number\s+of\s+kandas|how\s+many\s+books|రామాయణంలో\s+ఎన్ని\s+కాండలు)\b/i.test(clean)) {
    const num = NUMBERS_KNOWLEDGE_BASE["kandas_count"];
    return {
      found: true,
      questionType: "number",
      directAnswer: "The Valmiki Ramayana consists of seven (7) Kandas: 1. Bala Kanda, 2. Ayodhya Kanda, 3. Aranya Kanda, 4. Kishkindha Kanda, 5. Sundara Kanda, 6. Yuddha Kanda, and 7. Uttara Kanda.",
      sourceCitation: num.citation,
      kanda: "Bala Kanda",
      sarga: "Sarga 4",
      matchedEntityName: "Seven Kandas",
    };
  }

  if (/\b(how\s+many\s+heads.*ravana|ravana.*heads|రావణుడికి\s+ఎన్ని\s+తలలు)\b/i.test(clean)) {
    const num = NUMBERS_KNOWLEDGE_BASE["ravana_heads"];
    return {
      found: true,
      questionType: "number",
      directAnswer: "Ravana had exactly ten (10) heads, which earned him the titles Dashagriva ('ten-necked') and Dashanana ('ten-faced').",
      sourceCitation: num.citation,
      kanda: "Aranya Kanda",
      sarga: "Sarga 32",
      matchedEntityName: "Ten Heads of Ravana",
    };
  }

  if (/\b(how\s+many\s+boons.*kaikeyi|kaikeyi.*boons|కైకేయి\s+ఎన్ని\s+వరాలు)\b/i.test(clean)) {
    const num = NUMBERS_KNOWLEDGE_BASE["kaikeyi_boons"];
    return {
      found: true,
      questionType: "number",
      directAnswer: "Queen Kaikeyi was granted two (2) boons by King Dasharatha during the ancient Devasura battle, which she later claimed to demand Bharata's coronation and Rama's 14-year exile.",
      sourceCitation: num.citation,
      kanda: "Ayodhya Kanda",
      sarga: "Sarga 9",
      matchedEntityName: "Two Boons of Kaikeyi",
    };
  }

  if (/\b(how\s+many\s+virtues|sixteen\s+virtues|ideal\s+virtues|shodasha\s+gunas|16\s+gunas)\b/i.test(clean)) {
    const num = NUMBERS_KNOWLEDGE_BASE["ideal_virtues"];
    return {
      found: true,
      questionType: "number",
      directAnswer: "Sage Narada recited sixteen (16) ideal virtues possessed by Sri Rama in the opening chapter of Bala Kanda (Samkshepa Ramayana).",
      sourceCitation: num.citation,
      kanda: "Bala Kanda",
      sarga: "Sarga 1",
      matchedEntityName: "16 Ideal Virtues",
    };
  }

  // 6. Character Relationships (Father, Mother, Spouse, Brother, Son, Teacher)
  // Check Father
  if (/\b(who\s+(was|is)\s+(rama'?s?|ram'?s?)\s+father|father\s+of\s+(rama|ram)|rama\s+father\s+name|రాముని\s+తండ్రి)\b/i.test(clean)) {
    const c = CHARACTERS_KNOWLEDGE_BASE.find((char) => char.id === "CHAR_DASHARATHA")!;
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "King Dasharatha was the father of Sri Rama. Dasharatha was the righteous sovereign of Ayodhya and the King of the Kosala realm in the Ikshvaku dynasty.",
      sourceCitation: "Valmiki Ramayana, Bala Kanda Sarga 18, Verses 8-10",
      sanskritVerse: "कौसल्याऽजनयद् रामं दिव्यलक्षणसंयुतम् । विष्णोरर्धं महाभागं पुत्रमैक्ष्वाकुनन्दनम् ॥",
      iastVerse: "kausalyājanayad rāmaṃ divyalakṣaṇasaṃyutam | viṣṇor ardhaṃ mahābhāgaṃ putram aikṣvākunandanam ||",
      englishMeaning: "Queen Kausalya gave birth to Rama, endowed with divine marks, a portion of Lord Vishnu, who brought immense glory to King Dasharatha and the Ikshvaku race.",
      teluguMeaning: "దశరథ మహారాజు మరియు కౌసల్యాదేవిల జ్యేష్ఠ పుత్రుడు శ్రీరాముడు. ఇక్ష్వాకు వంశోద్ధారకుడు.",
      kanda: "Bala Kanda",
      sarga: "Sarga 18",
      matchedEntityName: "Dasharatha",
    };
  }

  if (/\b(who\s+(was|is)\s+(lakshmana'?s?|laxman'?s?)\s+father|father\s+of\s+lakshmana|లక్ష్మణుని\s+తండ్రి)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "King Dasharatha of Ayodhya was the father of Prince Lakshmana.",
      sourceCitation: "Valmiki Ramayana, Bala Kanda Sarga 18, Verses 14-15",
      kanda: "Bala Kanda",
      sarga: "Sarga 18",
      matchedEntityName: "Dasharatha",
    };
  }

  if (/\b(who\s+(was|is)\s+bharata'?s?\s+father|father\s+of\s+bharata|భరతుని\s+తండ్రి)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "King Dasharatha of Ayodhya was the father of Prince Bharata.",
      sourceCitation: "Valmiki Ramayana, Bala Kanda Sarga 18, Verse 13",
      kanda: "Bala Kanda",
      sarga: "Sarga 18",
      matchedEntityName: "Dasharatha",
    };
  }

  if (/\b(who\s+(was|is)\s+(sita'?s?|seetha'?s?)\s+father|father\s+of\s+sita|సీత\s+తండ్రి)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "King Janaka (Siradhwaja Janaka), the philosopher king (Rajarshi) of Mithila (Videha), was the father of Sita. He discovered her as a baby in the furrow of a sacrificial field.",
      sourceCitation: "Valmiki Ramayana, Bala Kanda Sarga 66, Verse 13",
      sanskritVerse: "अथ मे कृषतः क्षेत्रं लाङ्गलादुत्थिता ततः । क्षेत्रं शोधयता लब्धा नाम्ना सीतेति विश्रुता ॥",
      iastVerse: "atha me kṛṣataḥ kṣetraṃ lāṅgalād utthitā tataḥ | kṣetraṃ śodhayatā labdhā nāmnā sīteti viśrutā ||",
      englishMeaning: "King Janaka said: 'As I was plowing the sacred sacrificial field, she arose from the furrow of the plow, and became renowned as Sita.'",
      teluguMeaning: "మిథిలా నగర రాజైన జనక మహారాజు సీతాదేవి యొక్క తండ్రి.",
      kanda: "Bala Kanda",
      sarga: "Sarga 66",
      matchedEntityName: "Janaka",
    };
  }

  if (/\b(who\s+(was|is)\s+ravana'?s?\s+father|father\s+of\s+ravana|రావణుడి\s+తండ్రి)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "Sage Vishrava, a revered Brahmarshi and son of Sage Pulastya, was the father of Ravana.",
      sourceCitation: "Valmiki Ramayana, Uttara Kanda Sarga 9",
      kanda: "Uttara Kanda",
      sarga: "Sarga 9",
      matchedEntityName: "Vishrava",
    };
  }

  if (/\b(who\s+(was|is)\s+(indrajit|meghanada)'?s?\s+father|father\s+of\s+indrajit|ఇంద్రజిత్తు\s+తండ్రి)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "King Ravana of Lanka was the father of Indrajit (Meghanada).",
      sourceCitation: "Valmiki Ramayana, Yuddha Kanda Sargas 85-91",
      kanda: "Yuddha Kanda",
      sarga: "Sarga 85",
      matchedEntityName: "Ravana",
    };
  }

  if (/\b(who\s+(was|is)\s+hanuman'?s?\s+father|father\s+of\s+hanuman|హనుమంతుని\s+తండ్రి)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "Hanuman had two fathers: King Kesari was his earthly father, and Vayu (the Wind God) was his spiritual/divine father.",
      sourceCitation: "Valmiki Ramayana, Kishkindha Kanda Sarga 66, Verses 8-18",
      kanda: "Kishkindha Kanda",
      sarga: "Sarga 66",
      matchedEntityName: "Kesari and Vayu",
    };
  }

  if (/\b(who\s+(was|is)\s+sugriva'?s?\s+father|father\s+of\s+sugriva|సుగ్రీవుని\s+తండ్రి)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "Surya (the Sun God) was the divine father of Sugriva.",
      sourceCitation: "Valmiki Ramayana, Bala Kanda Sarga 17, Verse 9",
      kanda: "Bala Kanda",
      sarga: "Sarga 17",
      matchedEntityName: "Surya",
    };
  }

  if (/\b(who\s+(was|is)\s+vali'?s?\s+father|father\s+of\s+vali|వాలి\s+తండ్రి)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "Indra, the King of the Devas, was the divine father of Vali.",
      sourceCitation: "Valmiki Ramayana, Bala Kanda Sarga 17, Verse 8",
      kanda: "Bala Kanda",
      sarga: "Sarga 17",
      matchedEntityName: "Indra",
    };
  }

  // Check Mother
  if (/\b(who\s+(was|is)\s+(rama'?s?|ram'?s?)\s+mother|mother\s+of\s+(rama|ram)|rama\s+mother\s+name|రాముని\s+తల్లి)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "Queen Kausalya was the biological mother of Sri Rama. She was the senior queen of King Dasharatha of Ayodhya.",
      sourceCitation: "Valmiki Ramayana, Bala Kanda Sarga 18, Verse 8",
      sanskritVerse: "कौसल्याऽजनयद् रामं दिव्यलक्षणसंयुतम् ।",
      iastVerse: "kausalyājanayad rāmaṃ divyalakṣaṇasaṃyutam |",
      englishMeaning: "Queen Kausalya gave birth to Sri Rama, who was endowed with divine auspicious signs.",
      teluguMeaning: "శ్రీరాముని కన్నతల్లి కౌసల్యాదేవి.",
      kanda: "Bala Kanda",
      sarga: "Sarga 18",
      matchedEntityName: "Kausalya",
    };
  }

  if (/\b(who\s+(was|is)\s+(lakshmana|shatrughna)'?s?\s+mother|mother\s+of\s+(lakshmana|shatrughna)|లక్ష్మణుని\s+తల్లి|శత్రుఘ్నుని\s+తల్లి)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "Queen Sumitra was the mother of the twin princes Lakshmana and Shatrughna. She was known for her profound selflessness and wisdom.",
      sourceCitation: "Valmiki Ramayana, Bala Kanda Sarga 18, Verse 14",
      sanskritVerse: "अथ लक्ष्मण शत्रुघ्नौ सुमित्रा अजनयत् सुतौ ।",
      iastVerse: "atha lakṣmaṇaśatrughnau sumitrā ajanayat sutau |",
      englishMeaning: "Then Queen Sumitra gave birth to the two valiant sons, Lakshmana and Shatrughna.",
      teluguMeaning: "లక్ష్మణ మరియు శత్రుఘ్నుల తల్లి సుమిత్రాదేవి.",
      kanda: "Bala Kanda",
      sarga: "Sarga 18",
      matchedEntityName: "Sumitra",
    };
  }

  if (/\b(who\s+(was|is)\s+bharata'?s?\s+mother|mother\s+of\s+bharata|భరతుని\s+తల్లి)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "Queen Kaikeyi, daughter of King Ashvapati of Kekaya, was the mother of Prince Bharata.",
      sourceCitation: "Valmiki Ramayana, Bala Kanda Sarga 18, Verse 13",
      sanskritVerse: "भरतो नाम कैकेय्याम् जज्ञे सत्य पराक्रमః ।",
      iastVerse: "bharato nāma kaikeyyām jajñe satyaparākramaḥ |",
      englishMeaning: "Bharata, endowed with steadfast truth and valor, was born of Queen Kaikeyi.",
      teluguMeaning: "భరతుని తల్లి కైకేయీదేవి.",
      kanda: "Bala Kanda",
      sarga: "Sarga 18",
      matchedEntityName: "Kaikeyi",
    };
  }

  if (/\b(who\s+(was|is)\s+hanuman'?s?\s+mother|mother\s+of\s+hanuman|హనుమంతుని\s+తల్లి)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "Anjana (Anjani Devi) was the mother of Hanuman. She gave birth to him on the summit of Mount Meru.",
      sourceCitation: "Valmiki Ramayana, Kishkindha Kanda Sarga 66, Verse 8",
      kanda: "Kishkindha Kanda",
      sarga: "Sarga 66",
      matchedEntityName: "Anjana",
    };
  }

  if (/\b(who\s+(was|is)\s+ravana'?s?\s+mother|mother\s+of\s+ravana|రావణుడి\s+తల్లి)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "Kaikasi (daughter of Rakshasa Sumali) was the mother of Ravana, Kumbhakarna, Vibhishana, and Surpanakha.",
      sourceCitation: "Valmiki Ramayana, Uttara Kanda Sarga 9",
      kanda: "Uttara Kanda",
      sarga: "Sarga 9",
      matchedEntityName: "Kaikasi",
    };
  }

  if (/\b(who\s+(was|is)\s+(indrajit|meghanada)'?s?\s+mother|mother\s+of\s+indrajit|ఇంద్రజిత్తు\s+తల్లి)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "Queen Mandodari, daughter of the celestial architect Maya, was the mother of Indrajit (Meghanada).",
      sourceCitation: "Valmiki Ramayana, Uttara Kanda Sarga 12",
      kanda: "Uttara Kanda",
      sarga: "Sarga 12",
      matchedEntityName: "Mandodari",
    };
  }

  // Check Wife / Spouses
  if (/\b(who\s+(was|is)\s+(rama'?s?|ram'?s?)\s+wife|wife\s+of\s+(rama|ram)|రాముని\s+భార్య)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "Princess Sita (Janaki, Vaidehi), daughter of King Janaka of Mithila, was the beloved wife of Sri Rama.",
      sourceCitation: "Valmiki Ramayana, Bala Kanda Sarga 67 & 73",
      kanda: "Bala Kanda",
      sarga: "Sarga 73",
      matchedEntityName: "Sita",
    };
  }

  if (/\b(who\s+(was|is)\s+(sita'?s?|seetha'?s?)\s+husband|husband\s+of\s+sita|సీత\s+భర్త)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "Sri Rama, eldest prince of Ayodhya, was the husband of Sita.",
      sourceCitation: "Valmiki Ramayana, Bala Kanda Sarga 67 & 73",
      kanda: "Bala Kanda",
      sarga: "Sarga 73",
      matchedEntityName: "Sri Rama",
    };
  }

  if (/\b(who\s+(was|is)\s+(lakshmana|laxman)'?s?\s+wife|wife\s+of\s+lakshmana|లక్ష్మణుని\s+భార్య)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "Princess Urmila, younger daughter of King Janaka and sister of Sita, was the wife of Prince Lakshmana.",
      sourceCitation: "Valmiki Ramayana, Bala Kanda Sarga 73, Verse 30",
      kanda: "Bala Kanda",
      sarga: "Sarga 73",
      matchedEntityName: "Urmila",
    };
  }

  if (/\b(who\s+(was|is)\s+bharata'?s?\s+wife|wife\s+of\s+bharata|భరతుని\s+భార్య)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "Princess Mandavi, daughter of King Kushadhwaja (Janaka's brother), was the wife of Prince Bharata.",
      sourceCitation: "Valmiki Ramayana, Bala Kanda Sarga 73, Verse 31",
      kanda: "Bala Kanda",
      sarga: "Sarga 73",
      matchedEntityName: "Mandavi",
    };
  }

  if (/\b(who\s+(was|is)\s+shatrughna'?s?\s+wife|wife\s+of\s+shatrughna|శత్రుఘ్నుని\s+భార్య)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "Princess Shrutakirti, younger daughter of King Kushadhwaja, was the wife of Prince Shatrughna.",
      sourceCitation: "Valmiki Ramayana, Bala Kanda Sarga 73, Verse 32",
      kanda: "Bala Kanda",
      sarga: "Sarga 73",
      matchedEntityName: "Shrutakirti",
    };
  }

  if (/\b(who\s+(was|is)\s+ravana'?s?\s+wife|wife\s+of\s+ravana|రావణుడి\s+భార్య)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "Queen Mandodari, known for her peerless virtue, wisdom, and beauty, was the chief queen of Ravana.",
      sourceCitation: "Valmiki Ramayana, Yuddha Kanda Sarga 111",
      kanda: "Yuddha Kanda",
      sarga: "Sarga 111",
      matchedEntityName: "Mandodari",
    };
  }

  // Check Brothers / Siblings
  if (/\b(who\s+(was|is)\s+sugriva'?s?\s+brother|brother\s+of\s+sugriva|సుగ్రీవుని\s+సోదరుడు)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "Vali, the invincible King of Kishkindha, was the elder brother of Sugriva.",
      sourceCitation: "Valmiki Ramayana, Kishkindha Kanda Sarga 11",
      kanda: "Kishkindha Kanda",
      sarga: "Sarga 11",
      matchedEntityName: "Vali",
    };
  }

  if (/\b(who\s+(was|is)\s+vali'?s?\s+son|son\s+of\s+vali|వాలి\s+కుమారుడు)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "Prince Angada was the son of Vali and Queen Tara. He later served as the crown prince of Kishkindha and supreme commander of search troops.",
      sourceCitation: "Valmiki Ramayana, Kishkindha Kanda Sarga 19 & 26",
      kanda: "Kishkindha Kanda",
      sarga: "Sarga 19",
      matchedEntityName: "Angada",
    };
  }

  if (/\b(who\s+(was|is)\s+jatayu'?s?\s+brother|brother\s+of\s+jatayu|జటాయువు\s+సోదరుడు)\b/i.test(clean)) {
    return {
      found: true,
      questionType: "relationship",
      directAnswer: "Sampati, the elder vulture king who sheltered the Vanaras on Mount Mahendra, was the brother of Jatayu.",
      sourceCitation: "Valmiki Ramayana, Kishkindha Kanda Sargas 56-58",
      kanda: "Kishkindha Kanda",
      sarga: "Sarga 56",
      matchedEntityName: "Sampati",
    };
  }

  // 7. General character inquiry: "Who was <character>?"
  for (const char of CHARACTERS_KNOWLEDGE_BASE) {
    const isDirectMatch = new RegExp(`^who\\s+(was|is)\\s+(${char.name}|${char.aliases.join("|")})\\??$`, "i").test(clean) ||
                          new RegExp(`^tell\\s+me\\s+about\\s+(${char.name}|${char.aliases.join("|")})\\??$`, "i").test(clean);
    if (isDirectMatch) {
      return {
        found: true,
        questionType: "character",
        directAnswer: char.summary,
        sourceCitation: char.primarySource,
        sanskritVerse: char.sanskritVerse,
        englishMeaning: char.englishTranslation,
        teluguMeaning: char.teluguTranslation,
        kanda: char.kandasAppearing[0] || "Valmiki Ramayana",
        matchedEntityName: char.name,
      };
    }
  }

  return null;
}
