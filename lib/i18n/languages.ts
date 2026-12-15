export type SupportedLanguage =
  | "en" | "te" | "hi" | "ta" | "kn"
  | "bn" | "mr" | "gu" | "ml" | "pa"
  | "or" | "as" | "sa" | "ur" | "ne"
  | "fr" | "es" | "de" | "it" | "pt"
  | "ru" | "ar" | "zh" | "ja" | "ko"
  | "id" | "th" | "tr" | "nl" | "si";

export interface LanguageOption {
  code: SupportedLanguage;
  englishName: string;
  nativeName: string;
  locale: string;
  dir: "ltr" | "rtl";
  voiceGreeting: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: "en",
    englishName: "English",
    nativeName: "English",
    locale: "en-IN",
    dir: "ltr",
    voiceGreeting: "Welcome to Shrimad Valmiki Ramayana. How can I help you today?",
  },
  {
    code: "te",
    englishName: "Telugu",
    nativeName: "తెలుగు",
    locale: "te-IN",
    dir: "ltr",
    voiceGreeting: "శ్రీమద్ వాల్మీకి రామాయణానికి స్వాగతం. ఈ రోజు నేను మీకు ఎలా సహాయపడగలను?",
  },
  {
    code: "hi",
    englishName: "Hindi",
    nativeName: "हिन्दी",
    locale: "hi-IN",
    dir: "ltr",
    voiceGreeting: "श्रीमद् वाल्मीकि रामायण में आपका स्वागत है। आज मैं आपकी कैसे सहायता कर सकता हूँ?",
  },
  {
    code: "ta",
    englishName: "Tamil",
    nativeName: "தமிழ்",
    locale: "ta-IN",
    dir: "ltr",
    voiceGreeting: "ஸ்ரீமத் வால்மீகி ராமாயணத்திற்கு நல்வரவு. இன்று நான் உங்களுக்கு எப்படி உதவலாம்?",
  },
  {
    code: "kn",
    englishName: "Kannada",
    nativeName: "ಕನ್ನಡ",
    locale: "kn-IN",
    dir: "ltr",
    voiceGreeting: "ಶ್ರೀಮದ್ ವಾಲ್ಮೀಕಿ ರಾಮಾಯಣಕ್ಕೆ ಸ್ವಾಗತ. ಇಂದು ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಬಹುದು?",
  },
  {
    code: "bn",
    englishName: "Bengali",
    nativeName: "বাংলা",
    locale: "bn-IN",
    dir: "ltr",
    voiceGreeting: "শ্রীমদ্ বাল্মীকি রামায়ণে আপনাকে স্বাগতম। আজ আমি আপনাকে কীভাবে সাহায্য করতে পারি?",
  },
  {
    code: "mr",
    englishName: "Marathi",
    nativeName: "मराठी",
    locale: "mr-IN",
    dir: "ltr",
    voiceGreeting: "श्रीमद् वाल्मीकी रामायणामध्ये आपले स्वागत आहे. आज मी तुम्हाला कशी मदत करू शकतो?",
  },
  {
    code: "gu",
    englishName: "Gujarati",
    nativeName: "ગુજરાતી",
    locale: "gu-IN",
    dir: "ltr",
    voiceGreeting: "શ્રીમદ્ વાલ્મીકિ રામાયણમાં આપનું સ્વાગત છે. આજે હું આપની કેવી રીતે મદદ કરી શકું?",
  },
  {
    code: "ml",
    englishName: "Malayalam",
    nativeName: "മലയാളം",
    locale: "ml-IN",
    dir: "ltr",
    voiceGreeting: "ശ്രീമദ് വാല്മീകി രാമായണത്തിലേക്ക് സ്വാഗതം. ഇന്ന് ഞാൻ നിങ്ങളെ എങ്ങനെ സഹായിക്കാം?",
  },
  {
    code: "pa",
    englishName: "Punjabi",
    nativeName: "ਪੰਜਾਬੀ",
    locale: "pa-IN",
    dir: "ltr",
    voiceGreeting: "ਸ਼੍ਰੀਮਦ ਵਾਲਮੀਕਿ ਰਾਮਾਇਣ ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ। ਅੱਜ ਮੈਂ ਤੁਹਾਡੀ ਕਿਵੇਂ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ?",
  },
  {
    code: "or",
    englishName: "Odia",
    nativeName: "ଓଡ଼ିଆ",
    locale: "or-IN",
    dir: "ltr",
    voiceGreeting: "ଶ୍ରୀମଦ୍ ବାଲ୍ମୀକି ରାମାୟଣକୁ ସ୍ୱାଗତ। ଆଜି ମୁଁ ଆପଣଙ୍କୁ କିପରି ସାହାଯ୍ୟ କରିପାରିବି?",
  },
  {
    code: "as",
    englishName: "Assamese",
    nativeName: "অসমীয়া",
    locale: "as-IN",
    dir: "ltr",
    voiceGreeting: "শ্ৰীমদ্ বাল্মীকি ৰামায়ণলৈ আপোনাক স্বাগতম। আজি মই আপোনাক কেনেকৈ সহায় কৰিব পাৰোঁ?",
  },
  {
    code: "sa",
    englishName: "Sanskrit",
    nativeName: "संस्कृतम्",
    locale: "sa-IN",
    dir: "ltr",
    voiceGreeting: "श्रीमद्वाल्मीकिरामायणे स्वागतम्। अद्य अहं भवतः कथं साहाय्यं कर्तुं शक्नोमि?",
  },
  {
    code: "ur",
    englishName: "Urdu",
    nativeName: "اردو",
    locale: "ur-IN",
    dir: "rtl",
    voiceGreeting: "شریمد والمیکی رامائن میں خوش آمدید۔ آج میں آپ کی کیا مدد کر سکتا ہوں؟",
  },
  {
    code: "ne",
    englishName: "Nepali",
    nativeName: "नेपाली",
    locale: "ne-NP",
    dir: "ltr",
    voiceGreeting: "श्रीमद् वाल्मीकि रामायणमा स्वागत छ। आज म तपाईंलाई कसरी मद्दत गर्न सक्छु?",
  },
  {
    code: "fr",
    englishName: "French",
    nativeName: "Français",
    locale: "fr-FR",
    dir: "ltr",
    voiceGreeting: "Bienvenue dans le Shrimad Valmiki Ramayana. Comment puis-je vous aider aujourd'hui ?",
  },
  {
    code: "es",
    englishName: "Spanish",
    nativeName: "Español",
    locale: "es-ES",
    dir: "ltr",
    voiceGreeting: "Bienvenido al Shrimad Valmiki Ramayana. ¿Cómo puedo ayudarte hoy?",
  },
  {
    code: "de",
    englishName: "German",
    nativeName: "Deutsch",
    locale: "de-DE",
    dir: "ltr",
    voiceGreeting: "Willkommen beim Shrimad Valmiki Ramayana. Wie kann ich Ihnen heute helfen?",
  },
  {
    code: "it",
    englishName: "Italian",
    nativeName: "Italiano",
    locale: "it-IT",
    dir: "ltr",
    voiceGreeting: "Benvenuti nello Shrimad Valmiki Ramayana. Come posso aiutarti oggi?",
  },
  {
    code: "pt",
    englishName: "Portuguese",
    nativeName: "Português",
    locale: "pt-PT",
    dir: "ltr",
    voiceGreeting: "Bem-vindo ao Shrimad Valmiki Ramayana. Como posso ajudá-lo hoje?",
  },
  {
    code: "ru",
    englishName: "Russian",
    nativeName: "Русский",
    locale: "ru-RU",
    dir: "ltr",
    voiceGreeting: "Добро пожаловать в Шримад Валмики Рамаяну. Чем я могу вам помочь сегодня?",
  },
  {
    code: "ar",
    englishName: "Arabic",
    nativeName: "العربية",
    locale: "ar-SA",
    dir: "rtl",
    voiceGreeting: "مرحبًا بكم في شريماد فالميكي رامايانا. كيف يمكنني مساعدتكم اليوم؟",
  },
  {
    code: "zh",
    englishName: "Chinese",
    nativeName: "中文",
    locale: "zh-CN",
    dir: "ltr",
    voiceGreeting: "欢迎来到《室利末·蚁垤罗摩衍那》。今天我能为您做些什么？",
  },
  {
    code: "ja",
    englishName: "Japanese",
    nativeName: "日本語",
    locale: "ja-JP",
    dir: "ltr",
    voiceGreeting: "シュリーマド・ヴァールミーキ・ラーマーヤナへようこそ。本日はどのようなご用件でしょうか。",
  },
  {
    code: "ko",
    englishName: "Korean",
    nativeName: "한국어",
    locale: "ko-KR",
    dir: "ltr",
    voiceGreeting: "슈리마드 발미키 라마야나에 오신 것을 환영합니다. 오늘 무엇을 도와드릴까요?",
  },
  {
    code: "id",
    englishName: "Indonesian",
    nativeName: "Bahasa Indonesia",
    locale: "id-ID",
    dir: "ltr",
    voiceGreeting: "Selamat datang di Shrimad Valmiki Ramayana. Ada yang bisa saya bantu hari ini?",
  },
  {
    code: "th",
    englishName: "Thai",
    nativeName: "ไทย",
    locale: "th-TH",
    dir: "ltr",
    voiceGreeting: "ยินดีต้อนรับสู่ศรีมัท วาลมีกิ รามายณะ วันนี้ฉันสามารถช่วยคุณได้อย่างไร?",
  },
  {
    code: "tr",
    englishName: "Turkish",
    nativeName: "Türkçe",
    locale: "tr-TR",
    dir: "ltr",
    voiceGreeting: "Shrimad Valmiki Ramayana'ya hoş geldiniz. Bugün size nasıl yardımcı olabilirim?",
  },
  {
    code: "nl",
    englishName: "Dutch",
    nativeName: "Nederlands",
    locale: "nl-NL",
    dir: "ltr",
    voiceGreeting: "Welkom bij de Shrimad Valmiki Ramayana. Hoe kan ik u vandaag helpen?",
  },
  {
    code: "si",
    englishName: "Sinhala",
    nativeName: "සිංහල",
    locale: "si-LK",
    dir: "ltr",
    voiceGreeting: "ශ්‍රීමද් වාල්මීකි රාමායණයට සාදරයෙන් පිළිගනිමු. අද මම ඔබට කෙසේ උදව් කළ හැකිද?",
  },
];

export const DEFAULT_LANGUAGE: SupportedLanguage = "en";

/**
 * Single source of truth for languages that are 100% translated and approved
 * for display in user-facing UI selectors.
 * All 30 language definitions in SUPPORTED_LANGUAGES remain intact for
 * dictionaries, authoring packs, RTL infrastructure, and future releases.
 */
export const COMPLETED_LANGUAGE_CODES: readonly SupportedLanguage[] = [
  "en",
  "te",
  "hi",
  "ta",
  "kn",
  "bn",
  "mr",
  "gu",
  "ml",
  "pa",
] as const;

const COMPLETED_CODE_SET = new Set<string>(COMPLETED_LANGUAGE_CODES);

export const AVAILABLE_UI_LANGUAGES: LanguageOption[] = COMPLETED_LANGUAGE_CODES.map(
  (code) => SUPPORTED_LANGUAGES.find((l) => l.code === code)!
);

export function isAvailableUILanguage(
  code: string | null | undefined
): code is SupportedLanguage {
  return Boolean(code && COMPLETED_CODE_SET.has(code));
}

export function resolveAvailableUILanguage(
  code: string | null | undefined
): SupportedLanguage {
  return isAvailableUILanguage(code) ? code : DEFAULT_LANGUAGE;
}

const SUPPORTED_CODE_SET = new Set<string>(SUPPORTED_LANGUAGES.map((l) => l.code));

export function isSupportedLanguage(code: string | null | undefined): code is SupportedLanguage {
  return Boolean(code && SUPPORTED_CODE_SET.has(code));
}

export function getLanguageOption(code: SupportedLanguage): LanguageOption {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) || SUPPORTED_LANGUAGES[0];
}
