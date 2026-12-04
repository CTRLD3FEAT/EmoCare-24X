import { Language } from '@/types'

const translations: Record<Language, Record<string, string>> = {
  en: {
    // Core UI
    app_name: '24X',
    tagline: 'Help when you need it most',
    select_language: 'Choose your language',
    choose_channel: 'How would you like to connect?',
    disclaimer: 'If you are in immediate danger, please call emergency services directly.',

    // Channels
    channel_chat: 'Chat Now',
    channel_chat_desc: 'Talk with our AI companion instantly',
    channel_voice: 'Voice Call',
    channel_voice_desc: 'Speak with someone who cares',

    // Landing page
    hero_title: 'Your feelings matter',
    hero_subtitle: 'Safe, confidential, and always here — no judgment',
    start_chat: 'Start Chatting',
    learn_more: 'Learn More',

    // Chat interface
    chat_welcome: "Hello. I'm here for you.",
    chat_placeholder: 'Type your message...',
    send: 'Send',
    speaking_to: 'Speaking with 24X',
    risk_low: 'Low Risk',
    risk_moderate: 'Moderate',
    risk_high: 'High Risk',
    risk_critical: 'Critical',
    stay_safe: 'Stay Safe',
    resources_available: 'Resources Available Near You',
    get_help_now: 'Get Immediate Help',
    schedule_check_in: 'Schedule Follow-up',
    save_safety_plan: 'Save Safety Plan',

    // Safety plan
    safety_plan_title: 'Your Safety Plan',
    warning_signs: 'Warning Signs I Notice',
    coping_strategies: 'Things That Have Helped Before',
    social_contacts: 'People I Can Reach Out To',
    professional_help: 'Professional Resources',
    reasons_to_live: 'Reasons I Want to Keep Going',
    create_plan: 'Create My Plan',
    download_plan: 'Download PDF',

    // Trusted contacts
    trusted_contacts: 'Trusted Contacts',
    add_contact: 'Add Contact',
    contact_name: 'Name',
    relationship: 'Relationship',
    phone_number: 'Phone Number',
    consent_prompt:
      'We may notify this person if we sense you are in serious distress. This helps ensure your safety.',
    consent_yes: 'Yes, notify them',
    consent_no: 'No, keep it private',
    save_contact: 'Save Contact',
    cancel: 'Cancel',

    // Crisis messages
    crisis_urgent:
      "I hear you're going through something very difficult. You matter, and there is hope.",
    crisis_escalation:
      "Because of what you've shared, I want to make sure you connect with someone who can help more directly.",
    next_steps: 'Here are some steps that might help:',
  },

  si: {
    // Core UI
    app_name: '24X',
    tagline: 'ඔබට අවශ්‍ය වන විට උදව්',
    select_language: 'භාෂාව තෝරන්න',
    choose_channel: 'ඔබ කෙසේ සම්බන්ධ වීමට අවශ්‍යද?',
    disclaimer: 'ඔබ හදිසි අවදානමක නම්, කරුණාකර හදිසි සේවා වෙත ඇමතුමක් කරන්න.',

    // Channels
    channel_chat: 'චැට් කරන්න',
    channel_chat_desc: 'අපගේ කෘතිම බුද්ධිය සමඟ කතා කරන්න',
    channel_voice: 'කතා කරන්න',
    channel_voice_desc: 'මනස්සාර්ථකව ඇසෙන කෙනෙකු සමඟ',

    // Landing page
    hero_title: 'ඔබේ හැඟීම් වැදගත්',
    hero_subtitle: 'ආරක්ෂිත, රහස්‍ය සහ සැමවිටම මෙහි — නොවිනිශ්චායි',
    start_chat: 'චැට් ආරම්භ කරන්න',
    learn_more: 'තව දැනගන්න',

    // Chat interface
    chat_welcome: 'ආයුබෝවන්, මම ඔබ සමඟ ඉන්නවා.',
    chat_placeholder: 'ඔබේ පණිවිඩය ලියන්න...',
    send: 'ප්‍රේෂණය',
    speaking_to: '24X සමඟ කතා කරයි',
    risk_low: 'අඩු අවදානම',
    risk_moderate: 'මධ්‍යස්ථ',
    risk_high: 'අධික අවදානම',
    risk_critical: 'අතිගන්විය',
    stay_safe: 'ආරක්ෂිතව ඉන්න',
    resources_available: 'ඔබ අසළ ප්‍රවේශ්‍ය විය හැකි සම්පත්',
    get_help_now: 'අවශ්‍ය උදව් ලබා ගන්න',
    schedule_check_in: 'අනුගමනය නිර්ધාරණය කරන්න',
    save_safety_plan: 'ආරක්ෂක සැලැස්ම හිතුවාක්',

    // Safety plan
    safety_plan_title: 'ඔබේ ආරක්ෂක සැලැස්ම',
    warning_signs: 'මම නිරීක්ෂණය කරන අවදානම් ලක්ෂණ',
    coping_strategies: 'පෙර සහාය වූ දේ',
    social_contacts: 'මම සම්බන්ධ විය හැකි පුද්ගලයින්',
    professional_help: 'පාරජනිත සම්පත්',
    reasons_to_live: 'මම ජීවත් වීමට හේතු',
    create_plan: 'මගේ සැලැස්ම සාදන්න',
    download_plan: 'PDF බාගන්න',

    // Trusted contacts
    trusted_contacts: 'නිර්භාර පුද්ගලයින්',
    add_contact: 'සම්බන්ධතාවය එකතු කරන්න',
    contact_name: 'නම',
    relationship: 'සම්බන්ධය',
    phone_number: 'දුරකථන අංකය',
    consent_prompt:
      'ඔබ තදබල අතර පවතින බව අපි දැකිය හැකි නම්, අපි මෙම පුද්ගලයාට දැනුම් දිය හැකිය. මෙය ඔබේ ආරක්ෂාව සහතික කිරීමට උදව් වේ.',
    consent_yes: 'ඔව්, ඔවුන්ට දැනුම් දෙන්න',
    consent_no: 'නැහැ, ප්‍රයිවට් තබන්න',
    save_contact: 'සම්බන්ධතාවය හිතුවාක්',
    cancel: 'අවලංගු කරන්න',

    // Crisis messages
    crisis_urgent:
      'මම තේරුම් ගන්නවා ඔබ අතිශයින් දුෂ්කර අත්දැකීමක් ගමන් කරන බව. ඔබ වැදගත් වෙනවා, සහ බලාපොරොත්තුවක් තියෙනවා.',
    crisis_escalation:
      'ඔබ දක්වා කරන දේ නිසා, ඔබට වැඩිපුර උදව් කළ හැකි පුද්ගලයෙකු සමඟ සම්බන්ධ වීමට මම කැමතියි.',
    next_steps: 'මෙන්න උදව් විය හැකි දීර්ඝ පියවර:',
  },

  ta: {
    // Core UI
    app_name: '24X',
    tagline: 'நீங்கள் தேவைப்படும் போது உதவி',
    select_language: 'மொழியை தேர்வுசெய்க',
    choose_channel: 'எப்படி தொடர்பு கொள்ள விரும்புகிறீர்கள்?',
    disclaimer: 'நீங்கள் அவசர சூழலில் இருந்தால், அவசர சேவைகளுக்கு நேரடியாக அழையவும்.',

    // Channels
    channel_chat: 'சாட் செய்யுங்கள்',
    channel_chat_desc: 'எங்கள் AI தோழமுடன் உடனடியாக பேசுங்கள்',
    channel_voice: 'கவ் அழைப்பு',
    channel_voice_desc: 'பரவாயில்லை கேட்கும் ஒரு நபருடன் பேசுங்கள்',

    // Landing page
    hero_title: 'உங்கள் உணர்வுகள் முக்கியம்',
    hero_subtitle: 'பாதுகாப்பான, நம்பிக்கையுடன், எப்போதும் இங்கே - கண்டனம் இல்லை',
    start_chat: 'சாட் தொடங்கு',
    learn_more: 'மற்ற விவரங்கள்',

    // Chat interface
    chat_welcome: 'வணக்கம். நான் உங்களுக்காக இருக்கிறேன்.',
    chat_placeholder: 'உங்கள் செய்தியை தட்டச்சு செய்யுங்கள்...',
    send: 'அனுப்பு',
    speaking_to: '24X உடன் பேசுகிறீர்கள்',
    risk_low: 'குறைந்த ஆபத்து',
    risk_moderate: 'மிதமானது',
    risk_high: 'அதிக ஆபத்து',
    risk_critical: 'வாழ்க்கை ஆபத்து',
    stay_safe: 'பாதுகாப்பாக இருங்கள்',
    resources_available: 'உங்கள் அருகிலுள்ள வளங்கள்',
    get_help_now: 'உடனடியாக உதவி பெறுங்கள்',
    schedule_check_in: 'செக்இன்schedule',
    save_safety_plan: 'பாதுகாப்பு திட்டத்தை காப்பாற்று',

    // Safety plan
    safety_plan_title: 'உங்கள் பாதுகாப்பு திட்டம்',
    warning_signs: 'நான் குறிப்பிடும் அறிகுறிகள்',
    coping_strategies: 'முன்பு உதவிய விஷயங்கள்',
    social_contacts: 'நான் தொடர்பு கொள்ளக்கூடியவர்கள்',
    professional_help: 'திருத்தப்பட்ட வளங்கள்',
    reasons_to_live: 'நான் வாழ வேண்டும் காரணங்கள்',
    create_plan: 'எனது திட்டம் உருவாக்கு',
    download_plan: 'PDF பதிவிறக்கம்',

    // Trusted contacts
    trusted_contacts: 'நம்பிக்கையான தொடுதல்கள்',
    add_contact: 'தொடுதலை கூட்டு',
    contact_name: 'பெயர்',
    relationship: 'தொடர்பு',
    phone_number: 'தொலைபேசி எண்',
    consent_prompt:
      'நீங்கள் கவலை அல்லது மனநிலையில் இருப்பதை நாங்கள் கண்டுபிடித்தால், இந்த நபருக்கு தெரியப்படுத்தலாம். இது உங்கள் பாதுகாப்பை உறுதி செய்கிறது.',
    consent_yes: 'ஆம், தெரியப்படுத்துங்கள்',
    consent_no: 'இல்லை, தனிப்பட்டதாக வைக்கவும்',
    save_contact: 'தொடுதலை சேமி',
    cancel: 'ரத்து செய்',

    // Crisis messages
    crisis_urgent:
      'நீங்கள் மிகவும் கடினமான அனுபவத்தை கொண்டு செல்வதை நான் கேட்கிறேன். நீங்கள் முக்கியமானவர், மற்றும் நம்பிக்கை உள்ளது.',
    crisis_escalation:
      'நீங்கள் பகிர்ந்ததால், உங்களுக்கு மேலும் நேரடியாக உதவக்கூடிய யார்வருடன் தொடர்பு கொள்ள நான் விரும்புகிறேன்.',
    next_steps: 'இங்கு உதவக்கூடிய படிகள்:',
  },
}

export default translations
