import { Language } from '@/types'

const en = {
  // Core UI
  app_name: 'EmoCare 24X',
  tagline: 'Calm, confidential support — whenever you need someone',
  select_language: 'Choose your language',
  choose_channel: 'How would you like to connect?',
  explore_support: 'Explore support',
  disclaimer: 'If you are in immediate danger, please call 1191, 2477, 119, or 1990 directly.',
  quick_exit: 'Quick Exit',
  quick_exit_hint: 'Leave this page immediately',
  calm_now: 'Calm Now',
  calm_now_desc: '4-4-6 Breathing & 5-4-3-2-1 Grounding',
  back_home: 'Back to Home',
  theme_toggle: 'Toggle light or dark theme',

  // Channels
  channel_chat: 'Chat Now',
  channel_chat_desc: 'Write at your own pace with EmoCare 24X',
  channel_voice: 'Voice Call',
  channel_voice_desc: 'Speak aloud in English, Sinhala, or Tamil',
  channel_safety: 'My Safety Plan',
  channel_safety_desc: 'Build a personal plan & view 24/7 helplines',

  // Landing page
  hero_title: 'Your feelings matter',
  hero_subtitle: 'Safe, confidential, and always here — no judgment',
  start_chat: 'Start Chatting',
  learn_more: 'Learn More',

  // Chat interface
  chat_welcome: "Hello. I'm here with you.",
  chat_subwelcome: 'Take a slow breath. Share as much or as little as feels comfortable.',
  chat_placeholder: 'Type your message...',
  send: 'Send',
  speaking_to: 'Speaking with EmoCare 24X',
  status_thinking: 'Thinking gently…',
  status_listening: 'Listening — speak when ready',
  status_speaking: 'Speaking…',
  status_connecting: 'Connecting…',
  risk_low: 'Calm / Low',
  risk_moderate: 'Moderate',
  risk_high: 'High Support',
  risk_critical: 'Immediate Care',
  stay_safe: 'Stay Safe',
  resources_available: '24/7 Support in Sri Lanka',
  get_help_now: 'Get Immediate Help',
  schedule_check_in: 'Schedule Follow-up',
  save_safety_plan: 'Save Safety Plan',
  suggested_next: 'Gentle next steps',
  immediate_support_title: 'You do not have to carry this alone',
  immediate_support_body:
    'A caring human counselor is available right now, free and confidential. You can tap a number below to call directly or open your safety plan.',
  open_safety_plan: 'Open Safety Plan',
  call_samaritans: 'Call 1191 (Samaritans)',
  call_sama_sevana: 'Call 2477 (Sama Sevana)',
  call_police: 'Call 119 (Police)',
  call_ambulance: 'Call 1990 (Ambulance)',

  // Safety plan
  safety_plan_title: 'Your Personal Safety Plan',
  safety_plan_subtitle:
    'Based on the Stanley-Brown Safety Planning model. Saved privately on this device only.',
  saved_locally: 'Saved on this device',
  warning_signs: '1. Warning Signs I Notice',
  warning_signs_hint: 'Thoughts, moods, or situations that signal distress is rising',
  coping_strategies: '2. Internal Coping Strategies',
  coping_strategies_hint: 'Small things I can do on my own to steady myself',
  social_contacts: '3. People & Places That Comfort Me',
  social_contacts_hint: 'Safe places or everyday people who help me feel grounded',
  trusted_people_step: '4. People I Can Ask for Help',
  trusted_people_hint: 'Trusted family or friends I can message or call',
  professional_help: '5. 24/7 Sri Lankan Helplines & Hospitals',
  safe_environment_step: '6. Making My Space Safer & Reasons to Keep Going',
  safe_environment_label: 'Steps to keep my immediate environment safe',
  reasons_to_live: 'Reasons I Want to Keep Going',
  emergency_numbers: '24/7 Emergency & Crisis Numbers',
  create_plan: 'Save My Plan',
  download_plan: 'Download Summary',
  print_plan: 'Print',
  add_item: 'Add',

  // Trusted contacts
  trusted_contacts: 'Trusted Contacts',
  add_contact: 'Add Trusted Contact',
  contact_name: 'Name',
  relationship: 'Relationship',
  phone_number: 'Phone Number',
  consent_prompt:
    'With your permission, this contact is listed here so you can reach them quickly in difficult moments.',
  consent_yes: 'Yes, save with consent',
  consent_no: 'No, keep it private',
  save_contact: 'Save Contact',
  cancel: 'Cancel',

  // Calm Now modal
  calm_title: 'Take a Moment to Settle',
  calm_subtitle: 'There is no rush. Follow at whatever pace feels gentle for you.',
  tab_breathing: '4-4-6 Breathing',
  tab_grounding: '5-4-3-2-1 Grounding',
  tab_tipp: 'DBT TIPP Reset',
  breath_inhale: 'Breathe in slowly',
  breath_hold: 'Hold gently',
  breath_exhale: 'Breathe out slowly',
  breath_ready: 'Press start when ready',
  breath_start: 'Start',
  breath_pause: 'Pause',
  breath_reset: 'Reset',
  breath_cycles: 'Cycles completed',
  close: 'Close',

  // Help-seeking friction reduction
  what_happens_title: 'What happens when you call?',
  what_happens_free: 'Free & confidential — 1191 (Samaritans) and 2477 (Sama Sevana) are free 24/7.',
  what_happens_control: 'You stay in control — you never have to share your name unless you choose to.',
  what_happens_listen: 'Trained volunteers simply listen with warmth and without judgment.',

  // Crisis messages
  crisis_urgent:
    "I hear you're going through something very heavy. You matter, and support is right here.",
  crisis_escalation:
    'Connecting with a trusted person or trained Sri Lankan counselor can bring real relief right now.',
  next_steps: 'Here are some steps that might help:',
}

export type TranslationDictionary = typeof en

const si: TranslationDictionary = {
  // Core UI
  app_name: 'EmoCare 24X',
  tagline: 'ඔබට අවශ්‍ය සෑම මොහොතකම සන්සුන්, රහස්‍ය මානසික සහය',
  select_language: 'ඔබේ භාෂාව තෝරන්න',
  choose_channel: 'ඔබ සම්බන්ධ වීමට කැමති කෙසේද?',
  explore_support: 'සහාය විකල්ප බලන්න',
  disclaimer: 'ඔබ ක්ෂණික අවදානමක සිටී නම්, කරුණාකර 1191, 2477, 119 හෝ 1990 අංකයට කෙලින්ම අමතන්න.',
  quick_exit: 'ඉක්මනින් ඉවත් වන්න',
  quick_exit_hint: 'මෙම පිටුවෙන් වහාම ඉවත් වන්න',
  calm_now: 'සන්සුන් වන්න',
  calm_now_desc: '4-4-6 හුස්ම ගැනීම සහ 5-4-3-2-1 සිත සන්සුන් කිරීම',
  back_home: 'මුල් පිටුවට',
  theme_toggle: 'ආලෝක හෝ අඳුරු තේමාව මාරු කරන්න',

  // Channels
  channel_chat: 'දැන් කතාබහ කරන්න',
  channel_chat_desc: 'ඔබේම වේගයෙන් EmoCare 24X සමඟ ලියා කතා කරන්න',
  channel_voice: 'හඬ ඇමතුම',
  channel_voice_desc: 'සිංහල, දෙමළ හෝ ඉංග්‍රීසි භාෂාවෙන් කතා කරන්න',
  channel_safety: 'මගේ ආරක්ෂක සැලැස්ම',
  channel_safety_desc: 'පෞද්ගලික සැලැස්මක් සාදා 24/7 උපකාරක අංක බලන්න',

  // Landing page
  hero_title: 'ඔබේ හැඟීම් ඉතා වැදගත්',
  hero_subtitle: 'ආරක්ෂිත, රහස්‍ය සහ විනිශ්චයකින් තොරව සැමවිටම ඔබ ළඟින්',
  start_chat: 'කතාබහ ආරම්භ කරන්න',
  learn_more: 'තවදුරටත් දැනගන්න',

  // Chat interface
  chat_welcome: 'ආයුබෝවන්. මම ඔබ සමඟ මෙහි සිටිනවා.',
  chat_subwelcome: 'හෙමින් හුස්මක් ගන්න. ඔබට පහසු ප්‍රමාණයට පමණක් බෙදා ගන්න.',
  chat_placeholder: 'ඔබේ පණිවිඩය මෙහි ලියන්න...',
  send: 'යවන්න',
  speaking_to: 'EmoCare 24X සමඟ කතා කරයි',
  status_thinking: 'සැලකිල්ලෙන් සිතමින් සිටී…',
  status_listening: 'සවන් දෙමින් සිටී — කතා කරන්න',
  status_speaking: 'කතා කරමින් සිටී…',
  status_connecting: 'සම්බන්ධ වෙමින් පවතී…',
  risk_low: 'සන්සුන් / අඩු',
  risk_moderate: 'මධ්‍යම',
  risk_high: 'වැඩි සහය අවශ්‍යයි',
  risk_critical: 'ක්ෂණික සහය',
  stay_safe: 'ආරක්ෂිතව සිටින්න',
  resources_available: 'ශ්‍රී ලංකාවේ 24/7 උපකාරක සේවා',
  get_help_now: 'ක්ෂණික උදව් ලබා ගන්න',
  schedule_check_in: 'පසුව සම්බන්ධ වීමට සැලසුම් කරන්න',
  save_safety_plan: 'ආරක්ෂක සැලැස්ම සුරකින්න',
  suggested_next: 'ඔබට උදව් විය හැකි පියවර',
  immediate_support_title: 'ඔබ මෙය තනිවම දරා සිටිය යුතු නැත',
  immediate_support_body:
    'පුහුණු උපදේශකයෙකු දැන්ම ඔබට සවන් දීමට සූදානම්. නොමිලේ සහ රහස්‍යව කතා කිරීමට පහත අංකයක් තෝරන්න.',
  open_safety_plan: 'ආරක්ෂක සැලැස්ම විවෘත කරන්න',
  call_samaritans: '1191 අමතන්න (Samaritans)',
  call_sama_sevana: '2477 අමතන්න (සම සෙවණ)',
  call_police: '119 අමතන්න (පොලිසිය)',
  call_ambulance: '1990 අමතන්න (සුව සැරිය)',

  // Safety plan
  safety_plan_title: 'ඔබේ පෞද්ගලික ආරක්ෂක සැලැස්ම',
  safety_plan_subtitle:
    'Stanley-Brown ආරක්ෂක සැලසුම් ක්‍රමවේදය මත පදනම්ව සකසන ලදී. ඔබේ උපාංගයේ පමණක් ආරක්ෂිතව සුරැකේ.',
  saved_locally: 'මෙම උපාංගයේ සුරැකිණි',
  warning_signs: '1. මට දැනෙන පූර්ව අනතුරු ඇඟවීමේ ලක්ෂණ',
  warning_signs_hint: 'මානසික පීඩනය වැඩි වන බව හඳුනාගත හැකි සිතුවිලි හෝ හැඟීම්',
  coping_strategies: '2. මට තනිවම සිත සන්සුන් කර ගත හැකි ක්‍රම',
  coping_strategies_hint: 'ඔබටම සන්සුන් වීමට කළ හැකි සරල දේවල්',
  social_contacts: '3. මට සැනසීමක් ගෙන දෙන පුද්ගලයින් සහ ස්ථාන',
  social_contacts_hint: 'ඔබේ අවධානය වෙනතකට යොමු කර සන්සුන් කරන හිතවතුන් හෝ ස්ථාන',
  trusted_people_step: '4. මට උදව් ඉල්ලිය හැකි විශ්වාසවන්ත අය',
  trusted_people_hint: 'අමාරු වෙලාවක පණිවිඩයක් හෝ ඇමතුමක් දිය හැකි හිතවතුන්',
  professional_help: '5. ශ්‍රී ලංකාවේ 24/7 උපකාරක අංක සහ රෝහල්',
  safe_environment_step: '6. මගේ වටපිටාව ආරක්ෂිත කිරීම සහ ජීවත් වීමට හේතු',
  safe_environment_label: 'මගේ වටපිටාව ආරක්ෂිතව තබා ගැනීමට ගන්නා පියවර',
  reasons_to_live: 'මට ඉදිරියට යාමට ඇති හේතු',
  emergency_numbers: '24/7 හදිසි සහ උපකාරක අංක',
  create_plan: 'මගේ සැලැස්ම සුරකින්න',
  download_plan: 'සාරාංශය බාගන්න',
  print_plan: 'මුද්‍රණය කරන්න',
  add_item: 'එක් කරන්න',

  // Trusted contacts
  trusted_contacts: 'විශ්වාසවන්ත සම්බන්ධතා',
  add_contact: 'විශ්වාසවන්ත අයෙකු එක් කරන්න',
  contact_name: 'නම',
  relationship: 'සම්බන්ධතාවය',
  phone_number: 'දුරකථන අංකය',
  consent_prompt:
    'ඔබේ කැමැත්ත ඇතිව, අසීරු අවස්ථාවක ඉක්මනින් සම්බන්ධ වීම සඳහා මෙම අංකය මෙහි සටහන් කෙරේ.',
  consent_yes: 'ඔව්, කැමැත්තෙන් සුරකින්න',
  consent_no: 'නැහැ, පෞද්ගලිකව තබන්න',
  save_contact: 'සම්බන්ධතාවය සුරකින්න',
  cancel: 'අවලංගු කරන්න',

  // Calm Now modal
  calm_title: 'මොහොතක් සන්සුන් වෙමු',
  calm_subtitle: 'කලබල විය යුතු නැත. ඔබට පහසු වේගයෙන් මෙය අනුගමනය කරන්න.',
  tab_breathing: '4-4-6 හුස්ම ගැනීම',
  tab_grounding: '5-4-3-2-1 සිත සන්සුන් කිරීම',
  tab_tipp: 'DBT TIPP සන්සුන් වීම',
  breath_inhale: 'හෙමින් හුස්ම ගන්න',
  breath_hold: 'මොහොතක් රඳවා ගන්න',
  breath_exhale: 'හෙමින් හුස්ම පිට කරන්න',
  breath_ready: 'සූදානම් නම් ආරම්භ කරන්න',
  breath_start: 'ආරම්භ කරන්න',
  breath_pause: 'විරාමය',
  breath_reset: 'නැවත අරඹන්න',
  breath_cycles: 'සම්පූර්ණ කළ වාර ගණන',
  close: 'වසන්න',

  // Help-seeking friction reduction
  what_happens_title: 'ඔබ ඇමතුමක් ගත් විට සිදුවන්නේ කුමක්ද?',
  what_happens_free: 'සම්පූර්ණයෙන්ම නොමිලේ සහ රහස්‍යයි — 1191 (Samaritans) සහ 2477 (සම සෙවණ) පැය 24ම විවෘතයි.',
  what_happens_control: 'සම්පූර්ණ පාලනය ඔබ අතේ — ඔබ කැමති නම් මිස ඔබේ නම හෝ විස්තර පැවසීම අවශ්‍ය නැත.',
  what_happens_listen: 'පුහුණු ස්වේච්ඡා සේවකයින් විනිශ්චයකින් තොරව කරුණාවෙන් ඔබට සවන් දෙනු ඇත.',

  // Crisis messages
  crisis_urgent:
    'ඔබ ඉතා බරපතල හා අසීරු අත්දැකීමකට මුහුණ දෙන බව මට වැටහෙනවා. ඔබ ඉතා වටිනවා, ඔබට උදව් ලබා ගත හැකියි.',
  crisis_escalation:
    'මෙම මොහොතේ විශ්වාසවන්ත කෙනෙකු හෝ පුහුණු උපදේශකයෙකු සමඟ කතා කිරීම ඔබට විශාල සහනයක් විය හැකියි.',
  next_steps: 'ඔබට උදව් විය හැකි පියවර කිහිපයක්:',
}

const ta: TranslationDictionary = {
  // Core UI
  app_name: 'EmoCare 24X',
  tagline: 'உங்களுக்குத் தேவைப்படும் நேரத்தில் அமைதியான, இரகசியமான ஆதரவு',
  select_language: 'உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்',
  choose_channel: 'எவ்வாறு தொடர்பு கொள்ள விரும்புகிறீர்கள்?',
  explore_support: 'ஆதரவு வழிகளைக் காணுங்கள்',
  disclaimer: 'நீங்கள் உடனடி ஆபத்தில் இருந்தால், தயவுசெய்து 1191, 2477, 119 அல்லது 1990 ஐ நேரடியாக அழைக்கவும்.',
  quick_exit: 'உடனடி வெளியேற்றம்',
  quick_exit_hint: 'இந்தப் பக்கத்திலிருந்து உடனே வெளியேறவும்',
  calm_now: 'இப்போது அமைதியாகுங்கள்',
  calm_now_desc: '4-4-6 சுவாசப் பயிற்சி மற்றும் 5-4-3-2-1 மன அமைதி',
  back_home: 'முகப்புக்குச் செல்லவும்',
  theme_toggle: 'ஒளி அல்லது இருள் தோற்றத்தை மாற்றவும்',

  // Channels
  channel_chat: 'இப்போது உரையாடுங்கள்',
  channel_chat_desc: 'உங்கள் வேகத்தில் EmoCare 24X உடன் எழுதிப் பேசுங்கள்',
  channel_voice: 'குரல் அழைப்பு',
  channel_voice_desc: 'தமிழ், சிங்களம் அல்லது ஆங்கிலத்தில் பேசுங்கள்',
  channel_safety: 'எனது பாதுகாப்புத் திட்டம்',
  channel_safety_desc: 'தனிப்பட்ட திட்டத்தை உருவாக்கி 24/7 உதவி எண்களைப் பார்க்கவும்',

  // Landing page
  hero_title: 'உங்கள் உணர்வுகள் மிகவும் முக்கியம்',
  hero_subtitle: 'பாதுகாப்பான, இரகசியமான, தீர்ப்பில்லாத ஆதரவு — எப்போதும் உங்களுடன்',
  start_chat: 'உரையாடலைத் தொடங்குங்கள்',
  learn_more: 'மேலும் அறிய',

  // Chat interface
  chat_welcome: 'வணக்கம். நான் உங்களுக்காக இங்கே இருக்கிறேன்.',
  chat_subwelcome: 'மெதுவாக மூச்சு விடுங்கள். உங்களுக்கு வசதியாக இருப்பதை மட்டும் பகிருங்கள்.',
  chat_placeholder: 'உங்கள் செய்தியை இங்கே தட்டச்சு செய்யுங்கள்...',
  send: 'அனுப்பு',
  speaking_to: 'EmoCare 24X உடன் பேசுகிறீர்கள்',
  status_thinking: 'கவனமாகச் சிந்திக்கிறது…',
  status_listening: 'கேட்டுக் கொண்டிருக்கிறது — பேசலாம்',
  status_speaking: 'பேசுகிறது…',
  status_connecting: 'இணைக்கிறது…',
  risk_low: 'அமைதி / குறைவு',
  risk_moderate: 'மிதமானது',
  risk_high: 'அதிக ஆதரவு',
  risk_critical: 'உடனடி கவனிப்பு',
  stay_safe: 'பாதுகாப்பாக இருங்கள்',
  resources_available: 'இலங்கையில் 24/7 உதவிச் சேவைகள்',
  get_help_now: 'உடனடி உதவி பெறுங்கள்',
  schedule_check_in: 'தொடர் அழைப்பைத் திட்டமிடுங்கள்',
  save_safety_plan: 'பாதுகாப்புத் திட்டத்தைச் சேமிக்கவும்',
  suggested_next: 'உதவக்கூடிய அடுத்த படிகள்',
  immediate_support_title: 'இதை நீங்கள் தனியாகச் சுமக்க வேண்டியதில்லை',
  immediate_support_body:
    'அக்கறையுள்ள பயிற்சி பெற்ற ஆலோசகர் இப்போது இலவசமாகவும் இரகசியமாகவும் பேசத் தயாராக உள்ளார். கீழே உள்ள எண்ணைத் தட்டி உடனே அழைக்கலாம்.',
  open_safety_plan: 'பாதுகாப்புத் திட்டத்தைத் திறக்கவும்',
  call_samaritans: '1191 அழைக்கவும் (Samaritans)',
  call_sama_sevana: '2477 அழைக்கவும் (சம சேவன)',
  call_police: '119 அழைக்கவும் (காவல்துறை)',
  call_ambulance: '1990 அழைக்கவும் (ஆம்புலன்ஸ்)',

  // Safety plan
  safety_plan_title: 'உங்கள் தனிப்பட்ட பாதுகாப்புத் திட்டம்',
  safety_plan_subtitle:
    'Stanley-Brown பாதுகாப்புத் திட்ட மாதிரியின் அடிப்படையில் அமைக்கப்பட்டது. இந்தச் சாதனத்தில் மட்டுமே பாதுகாப்பாகச் சேமிக்கப்படும்.',
  saved_locally: 'இந்தச் சாதனத்தில் சேமிக்கப்பட்டது',
  warning_signs: '1. நான் கவனிக்கும் எச்சரிக்கை அறிகுறிகள்',
  warning_signs_hint: 'மன அழுத்தம் அதிகரிப்பதை உணர்த்தும் எண்ணங்கள், உணர்வுகள் அல்லது சூழல்கள்',
  coping_strategies: '2. என்னை நானே அமைதிப்படுத்தும் வழிகள்',
  coping_strategies_hint: 'தனியாக இருக்கும்போது மனதைச் சமநிலைப்படுத்த உதவும் சிறிய செயல்கள்',
  social_contacts: '3. எனக்கு ஆறுதல் தரும் மனிதர்கள் மற்றும் இடங்கள்',
  social_contacts_hint: 'கவனத்தைத் திசைதிருப்பி அமைதி தரும் பாதுகாப்பான இடங்கள் அல்லது நண்பர்கள்',
  trusted_people_step: '4. உதவி கேட்கக்கூடிய நம்பிக்கையானவர்கள்',
  trusted_people_hint: 'கடினமான நேரத்தில் செய்தி அனுப்பவோ அழைக்கவோ கூடிய குடும்பத்தினர் அல்லது நண்பர்கள்',
  professional_help: '5. இலங்கையின் 24/7 உதவி எண்கள் மற்றும் வைத்தியசாலைகள்',
  safe_environment_step: '6. சூழலைப் பாதுகாப்பாக்குதல் மற்றும் வாழ்வதற்கான காரணங்கள்',
  safe_environment_label: 'என் சுற்றுப்புறத்தைப் பாதுகாப்பாக வைத்திருக்க எடுக்கும் படிகள்',
  reasons_to_live: 'நான் தொடர்ந்து வாழ்வதற்கான காரணங்கள்',
  emergency_numbers: '24/7 அவசர மற்றும் உதவி எண்கள்',
  create_plan: 'என் திட்டத்தைச் சேமிக்கவும்',
  download_plan: 'சுருக்கத்தைப் பதிவிறக்கவும்',
  print_plan: 'அச்சிடு',
  add_item: 'சேர்',

  // Trusted contacts
  trusted_contacts: 'நம்பிக்கையான தொடர்புகள்',
  add_contact: 'நம்பிக்கையான தொடர்பைச் சேர்க்கவும்',
  contact_name: 'பெயர்',
  relationship: 'உறவுமுறை',
  phone_number: 'தொலைபேசி எண்',
  consent_prompt:
    'உங்கள் அனுமதியுடன், கடினமான நேரத்தில் விரைவாகத் தொடர்பு கொள்ள இந்த எண் இங்கே சேமிக்கப்படும்.',
  consent_yes: 'ஆம், அனுமதியுடன் சேமிக்கவும்',
  consent_no: 'இல்லை, தனிப்பட்டதாக வைக்கவும்',
  save_contact: 'தொடர்பைச் சேமிக்கவும்',
  cancel: 'ரத்து செய்',

  // Calm Now modal
  calm_title: 'ஒரு கணம் அமைதி பெறுவோம்',
  calm_subtitle: 'அவசரமில்லை. உங்களுக்கு வசதியான வேகத்தில் பின்பற்றுங்கள்.',
  tab_breathing: '4-4-6 சுவாசம்',
  tab_grounding: '5-4-3-2-1 மன அமைதி',
  tab_tipp: 'DBT TIPP அமைதி',
  breath_inhale: 'மெதுவாக மூச்சை உள்ளிழுக்கவும்',
  breath_hold: 'மெதுவாகப் பிடித்து வைக்கவும்',
  breath_exhale: 'மெதுவாக மூச்சை வெளிவிடவும்',
  breath_ready: 'தயாரானதும் தொடங்கவும்',
  breath_start: 'தொடங்கு',
  breath_pause: 'நிறுத்து',
  breath_reset: 'மீண்டும் தொடங்கு',
  breath_cycles: 'முடித்த சுற்றுகள்',
  close: 'மூடு',

  // Help-seeking friction reduction
  what_happens_title: 'நீங்கள் அழைக்கும்போது என்ன நடக்கும்?',
  what_happens_free: 'இலவசம் மற்றும் இரகசியமானது — 1191 (Samaritans) மற்றும் 2477 (சம சேவன) 24 மணி நேரமும் திறந்திருக்கும்.',
  what_happens_control: 'கட்டுப்பாடு உங்கள் கையில் — நீங்கள் விரும்பினாலன்றி உங்கள் பெயரைக் கூறத் தேவையில்லை.',
  what_happens_listen: 'பயிற்சி பெற்ற தன்னார்வலர்கள் எந்தத் தீர்ப்பும் இன்றி அன்புடன் செவிசாய்ப்பார்கள்.',

  // Crisis messages
  crisis_urgent:
    'நீங்கள் மிகவும் கடினமான சூழ்நிலையைக் கடந்து செல்கிறீர்கள் என்பதைப் புரிந்துகொள்கிறேன். நீங்கள் மிகவும் முக்கியமானவர்; இங்கே உதவி உள்ளது.',
  crisis_escalation:
    'நம்பிக்கையான ஒருவரிடமோ பயிற்சி பெற்ற இலங்கை ஆலோசகரிடமோ இப்போது பேசுவது உங்களுக்குப் பெரிய ஆறுதலைத் தரக்கூடும்.',
  next_steps: 'உதவக்கூடிய சில படிகள் இங்கே:',
}

const translations: Record<Language, TranslationDictionary> = {
  en,
  si,
  ta,
}

export default translations
