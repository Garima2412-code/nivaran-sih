
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Reveal } from '../common/Reveal';
import { EDITORIAL_EASE } from '../../utils/motion';
import { PUBLIC_COPY } from '../../utils/i18n';

const WORKFLOW_STAGES = {
  en: [
    { step: '01', title: 'Citizen Complaint', short: 'Plain-language intake', detail: 'A resident describes the civic concern in natural prose—in English or regional languages—along with a concise title and street-level location.', payload: 'POST /api/grievances  { title, description, location }' },
    { step: '02', title: 'AI Analysis', short: 'Entity & priority parsing', detail: 'The Express backend delegates the complaint text to the FastAPI AI engine to extract issue type, urgency level, plain-language summary, and semantic similarity.', payload: 'Category, Priority, Summary, Language, Confidence' },
    { step: '03', title: 'Department Routing', short: 'Automated unit matching', detail: 'Complaints are mapped directly to the responsible municipal department and linked with any nearby duplicate reports from other citizens.', payload: 'Department SLA Window & Duplicate Cluster Link' },
    { step: '04', title: 'Grievance Submission', short: 'Immutable ledger record', detail: 'A unique Grievance Reference ID (GRV-YYYY-XXXXX) is minted in MongoDB with initial SUBMITTED status history and computed SLA risk baseline.', payload: 'grievanceId: GRV-2026-XXXXX  |  status: SUBMITTED' },
    { step: '05', title: 'Tracking', short: 'Lifecycle & SLA watch', detail: 'Citizens follow every stage transition in plain language while background SLA monitors recalculate deadline risk for officers and administrators.', payload: 'SUBMITTED -> ASSIGNED -> IN_PROGRESS' },
    { step: '06', title: 'Resolution', short: 'Verified closure', detail: 'Officers document remedial notes when marking a complaint RESOLVED or CLOSED, updating the citizen timeline immediately.', payload: 'status: RESOLVED -> CLOSED  +  resolutionNote' },
  ],
  hi: [
    { step: '01', title: 'नागरिक शिकायत', short: 'सरल भाषा में शिकायत', detail: 'निवासी अपनी नागरिक समस्या को अंग्रेज़ी या क्षेत्रीय भाषा में, संक्षिप्त शीर्षक और सड़क के पते के साथ बताते हैं।', payload: 'POST /api/grievances  { title, description, location }' },
    { step: '02', title: 'AI विश्लेषण', short: 'समस्या और प्राथमिकता पहचान', detail: 'Express बैकएंड शिकायत को FastAPI AI इंजन तक भेजता है, जो समस्या का प्रकार, तात्कालिकता, सारांश और समानता पहचानता है।', payload: 'Category, Priority, Summary, Language, Confidence' },
    { step: '03', title: 'विभाग आवंटन', short: 'स्वचालित विभाग मिलान', detail: 'शिकायत को जिम्मेदार नगरपालिका विभाग से जोड़ा जाता है और आसपास की समान शिकायतों की पहचान की जाती है।', payload: 'Department SLA Window & Duplicate Cluster Link' },
    { step: '04', title: 'शिकायत पंजीकरण', short: 'स्थायी रिकॉर्ड निर्माण', detail: 'MongoDB में एक विशिष्ट शिकायत संदर्भ ID बनाई जाती है और प्रारंभिक स्थिति तथा SLA जोखिम दर्ज किए जाते हैं।', payload: 'grievanceId: GRV-2026-XXXXX  |  status: SUBMITTED' },
    { step: '05', title: 'शिकायत ट्रैकिंग', short: 'स्थिति और समय-सीमा निगरानी', detail: 'नागरिक प्रत्येक चरण की स्थिति सरल भाषा में देखते हैं। SLA मॉनिटर अधिकारियों के लिए समय-सीमा जोखिम की गणना करते हैं।', payload: 'SUBMITTED -> ASSIGNED -> IN_PROGRESS' },
    { step: '06', title: 'समाधान', short: 'सत्यापित निस्तारण', detail: 'अधिकारी शिकायत को हल या बंद करते समय समाधान का विवरण दर्ज करते हैं और नागरिक की टाइमलाइन अपडेट होती है।', payload: 'status: RESOLVED -> CLOSED  +  resolutionNote' },
  ],
  mr: [
    { step: '01', title: 'नागरिक तक्रार', short: 'सोप्या भाषेत तक्रार', detail: 'नागरिक आपली समस्या इंग्रजी किंवा प्रादेशिक भाषेत, संक्षिप्त शीर्षक आणि रस्त्याच्या पत्त्यासह मांडतात.', payload: 'POST /api/grievances  { title, description, location }' },
    { step: '02', title: 'AI विश्लेषण', short: 'समस्या आणि प्राधान्य ओळख', detail: 'Express बॅकएंड तक्रार FastAPI AI इंजिनकडे पाठवतो. ते समस्येचा प्रकार, तातडी, सारांश आणि समानता ओळखते.', payload: 'Category, Priority, Summary, Language, Confidence' },
    { step: '03', title: 'विभागाकडे पाठवणे', short: 'स्वयंचलित विभाग जुळवणी', detail: 'तक्रार संबंधित महानगरपालिका विभागाशी जोडली जाते आणि जवळच्या समान तक्रारी शोधल्या जातात.', payload: 'Department SLA Window & Duplicate Cluster Link' },
    { step: '04', title: 'तक्रार नोंदणी', short: 'कायमस्वरूपी नोंद', detail: 'MongoDB मध्ये विशिष्ट तक्रार संदर्भ ID तयार केली जाते आणि सुरुवातीची स्थिती व SLA जोखीम नोंदवली जाते.', payload: 'grievanceId: GRV-2026-XXXXX  |  status: SUBMITTED' },
    { step: '05', title: 'तक्रार ट्रॅकिंग', short: 'स्थिती आणि वेळेचे निरीक्षण', detail: 'नागरिक प्रत्येक टप्प्याची स्थिती सोप्या भाषेत पाहतात. SLA मॉनिटर अधिकाऱ्यांसाठी अंतिम मुदतीच्या जोखमीची गणना करतात.', payload: 'SUBMITTED -> ASSIGNED -> IN_PROGRESS' },
    { step: '06', title: 'निराकरण', short: 'पडताळणीसह पूर्णता', detail: 'तक्रार सोडवताना किंवा बंद करताना अधिकारी निराकरणाची नोंद करतात आणि नागरिकांची टाइमलाइन त्वरित अद्ययावत होते.', payload: 'status: RESOLVED -> CLOSED  +  resolutionNote' },
  ],
  ta: [
    { step: '01', title: 'குடிமக்கள் புகார்', short: 'எளிய மொழியில் பதிவு', detail: 'குடிமக்கள் தங்கள் பிரச்சினையை ஆங்கிலம் அல்லது பிராந்திய மொழியில், சுருக்கமான தலைப்பு மற்றும் தெரு முகவரியுடன் விவரிக்கிறார்கள்.', payload: 'POST /api/grievances  { title, description, location }' },
    { step: '02', title: 'AI பகுப்பாய்வு', short: 'பிரச்சினை மற்றும் முன்னுரிமை கண்டறிதல்', detail: 'Express பின்தளம் புகார் உரையை FastAPI AI சேவைக்கு அனுப்பி பிரச்சினை வகை, அவசரம், சுருக்கம் மற்றும் ஒற்றுமையைக் கண்டறிகிறது.', payload: 'Category, Priority, Summary, Language, Confidence' },
    { step: '03', title: 'துறைக்கு அனுப்புதல்', short: 'தானியங்கி துறை பொருத்தம்', detail: 'புகார்கள் பொறுப்பான நகராட்சி துறையுடன் இணைக்கப்பட்டு அருகிலுள்ள ஒரே மாதிரியான புகார்களும் கண்டறியப்படுகின்றன.', payload: 'Department SLA Window & Duplicate Cluster Link' },
    { step: '04', title: 'புகார் சமர்ப்பிப்பு', short: 'நிலையான பதிவு உருவாக்கம்', detail: 'MongoDB-யில் தனித்துவமான புகார் குறிப்பு ID உருவாக்கப்பட்டு ஆரம்ப நிலையும் SLA அபாயமும் பதிவு செய்யப்படுகின்றன.', payload: 'grievanceId: GRV-2026-XXXXX  |  status: SUBMITTED' },
    { step: '05', title: 'கண்காணிப்பு', short: 'நிலை மற்றும் காலக்கெடு கண்காணிப்பு', detail: 'குடிமக்கள் ஒவ்வொரு கட்டத்தின் நிலையையும் எளிய மொழியில் பார்க்கலாம். SLA கண்காணிப்பு காலக்கெடு அபாயத்தைக் கணக்கிடுகிறது.', payload: 'SUBMITTED -> ASSIGNED -> IN_PROGRESS' },
    { step: '06', title: 'தீர்வு', short: 'சரிபார்க்கப்பட்ட நிறைவு', detail: 'புகாரைத் தீர்க்கும்போதோ மூடும்போதோ அதிகாரிகள் தீர்வு விவரங்களைப் பதிவு செய்கிறார்கள்; குடிமக்களின் காலவரிசை உடனடியாகப் புதுப்பிக்கப்படுகிறது.', payload: 'status: RESOLVED -> CLOSED  +  resolutionNote' },
  ],
  te: [
    { step: '01', title: 'పౌర ఫిర్యాదు', short: 'సులభమైన భాషలో నమోదు', detail: 'పౌరులు తమ సమస్యను ఇంగ్లీష్ లేదా ప్రాంతీయ భాషలో, సంక్షిప్త శీర్షిక మరియు వీధి చిరునామాతో వివరిస్తారు.', payload: 'POST /api/grievances  { title, description, location }' },
    { step: '02', title: 'AI విశ్లేషణ', short: 'సమస్య మరియు ప్రాధాన్యత గుర్తింపు', detail: 'Express బ్యాకెండ్ ఫిర్యాదును FastAPI AI ఇంజిన్‌కు పంపి సమస్య రకం, అత్యవసరత, సారాంశం మరియు సారూప్యతను గుర్తిస్తుంది.', payload: 'Category, Priority, Summary, Language, Confidence' },
    { step: '03', title: 'శాఖకు కేటాయింపు', short: 'ఆటోమేటిక్ శాఖ సరిపోలిక', detail: 'ఫిర్యాదులు బాధ్యతగల మున్సిపల్ శాఖకు అనుసంధానించబడతాయి. సమీపంలోని ఇలాంటి ఫిర్యాదులు కూడా గుర్తించబడతాయి.', payload: 'Department SLA Window & Duplicate Cluster Link' },
    { step: '04', title: 'ఫిర్యాదు సమర్పణ', short: 'శాశ్వత రికార్డు సృష్టి', detail: 'MongoDBలో ప్రత్యేక ఫిర్యాదు సూచన ID సృష్టించబడుతుంది. ప్రారంభ స్థితి మరియు SLA ప్రమాదం నమోదు చేయబడతాయి.', payload: 'grievanceId: GRV-2026-XXXXX  |  status: SUBMITTED' },
    { step: '05', title: 'ట్రాకింగ్', short: 'స్థితి మరియు గడువు పర్యవేక్షణ', detail: 'పౌరులు ప్రతి దశ స్థితిని సులభమైన భాషలో చూడవచ్చు. SLA పర్యవేక్షణ అధికారులు గడువు ప్రమాదాన్ని లెక్కిస్తుంది.', payload: 'SUBMITTED -> ASSIGNED -> IN_PROGRESS' },
    { step: '06', title: 'పరిష్కారం', short: 'ధృవీకరించిన ముగింపు', detail: 'ఫిర్యాదును పరిష్కరించినప్పుడు లేదా మూసివేసినప్పుడు అధికారులు పరిష్కార వివరాలను నమోదు చేస్తారు. పౌరుల టైమ్‌లైన్ వెంటనే నవీకరించబడుతుంది.', payload: 'status: RESOLVED -> CLOSED  +  resolutionNote' },
  ],
};

const SECTION_COPY = {
  en: { eyebrow: 'How JanSahayAI Works', heading: 'A six-stage pipeline connecting citizen speech to municipal action.', intro: 'Select any stage in the sequence below to inspect how data flows across the React client, Node.js API gateway, FastAPI AI service, and MongoDB ledger.', stage: 'Stage', of: 'of', contract: 'System Contract' },
  hi: { eyebrow: 'JanSahayAI कैसे काम करता है', heading: 'नागरिक की बात को नगरपालिका की कार्रवाई से जोड़ने वाली छह चरणों की प्रक्रिया।', intro: 'नीचे किसी भी चरण को चुनकर देखें कि React, Node.js, FastAPI AI सेवा और MongoDB के बीच डेटा कैसे प्रवाहित होता है।', stage: 'चरण', of: 'में से', contract: 'सिस्टम प्रक्रिया' },
  mr: { eyebrow: 'JanSahayAI कसे कार्य करते', heading: 'नागरिकांच्या तक्रारीला महापालिकेच्या कृतीशी जोडणारी सहा टप्प्यांची प्रक्रिया.', intro: 'React, Node.js, FastAPI AI सेवा आणि MongoDB यांच्यात डेटा कसा प्रवाहित होतो हे पाहण्यासाठी खालील टप्पा निवडा.', stage: 'टप्पा', of: 'पैकी', contract: 'प्रणाली प्रक्रिया' },
  ta: { eyebrow: 'JanSahayAI எவ்வாறு செயல்படுகிறது', heading: 'குடிமக்களின் புகாரை நகராட்சி நடவடிக்கையுடன் இணைக்கும் ஆறு கட்ட செயல்முறை.', intro: 'React, Node.js, FastAPI AI சேவை மற்றும் MongoDB இடையே தரவு எவ்வாறு செல்கிறது என்பதைப் பார்க்க ஒரு கட்டத்தைத் தேர்ந்தெடுக்கவும்.', stage: 'கட்டம்', of: 'இல்', contract: 'கணினி செயல்முறை' },
  te: { eyebrow: 'JanSahayAI ఎలా పనిచేస్తుంది', heading: 'పౌరుల ఫిర్యాదును మున్సిపల్ చర్యతో అనుసంధానించే ఆరు దశల ప్రక్రియ.', intro: 'React, Node.js, FastAPI AI సేవ మరియు MongoDB మధ్య డేటా ఎలా ప్రవహిస్తుందో చూడటానికి ఒక దశను ఎంచుకోండి.', stage: 'దశ', of: 'లో', contract: 'సిస్టమ్ ప్రక్రియ' },
};

export default function WorkflowSection({ lang = 'en' }) {
  const [selected, setSelected] = useState(0);
  const currentLanguage = WORKFLOW_STAGES[lang] ? lang : 'en';
  const stages = WORKFLOW_STAGES[currentLanguage];
  const current = stages[selected];
  const t = SECTION_COPY[currentLanguage];

  return (
    <section
      id="how-it-works"
      className="bg-[#242725] text-[#F6F3EC] border-b border-[#3A3E3B] py-20 lg:py-24"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end pb-12 border-b border-white/15">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A68B59]">{t.eyebrow}</p>
              <h2 className="font-heading text-3xl sm:text-4xl font-semibold text-[#F6F3EC] mt-2 leading-tight">{t.heading}</h2>
            </div>
            <div className="lg:col-span-5">
              <p className="text-sm text-[#B9B4AA] leading-relaxed">{t.intro}</p>
            </div>
          </div>
        </Reveal>

        <div className="pt-12">
          <div className="relative">
            <div className="hidden lg:block h-[1px] bg-white/15 w-full relative mb-8">
              <motion.div
                className="h-[2px] bg-[#B56E55] -top-[0.5px] relative"
                animate={{ width: `${(selected / (stages.length - 1)) * 100}%` }}
                transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 lg:gap-4">
              {stages.map((item, idx) => {
                const isActive = idx === selected;
                const isPassed = idx < selected;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setSelected(idx)}
                    className={`text-left p-4 border transition-colors duration-200 cursor-pointer focus-visible:outline-2 ${
                      isActive
                        ? 'bg-[#F6F3EC] text-[#242725] border-[#F6F3EC]'
                        : isPassed
                        ? 'bg-[#2E322F] text-[#F6F3EC] border-[#A68B59]/60 hover:border-[#A68B59]'
                        : 'bg-transparent text-[#F6F3EC] border-white/15 hover:border-white/40'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className={`font-mono text-xs font-semibold ${isActive ? 'text-[#713B3B]' : 'text-[#A68B59]'}`}>
                        {item.step}
                      </span>
                      <span className={`w-2 h-2 ${isActive ? 'bg-[#713B3B]' : isPassed ? 'bg-[#A68B59]' : 'bg-white/20'}`} />
                    </div>
                    <p className="font-heading text-sm font-semibold leading-snug">{item.title}</p>
                    <p className={`text-xs mt-1 ${isActive ? 'text-[#585751]' : 'text-[#B9B4AA]'}`}>{item.short}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8 border border-white/15 bg-[#2B2F2C] p-6 sm:p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${currentLanguage}-${current.step}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
              >
                <div className="lg:col-span-7 space-y-2">
                  <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#E3A98F]">
                    {t.stage} {current.step} {t.of} 06 — {current.title}
                  </p>
                  <p className="text-base sm:text-lg text-[#F6F3EC] leading-relaxed">{current.detail}</p>
                </div>
                <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-white/15 pt-4 lg:pt-0 lg:pl-6">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#B9B4AA] mb-2">{t.contract}</p>
                  <code className="block font-mono text-xs text-[#E8E3D9] bg-[#242725] border border-white/10 px-3.5 py-3">
                    {current.payload}
                  </code>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
