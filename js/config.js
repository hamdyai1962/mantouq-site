// كل ما يتغير بين نسخة وأخرى في مكان واحد. لا أسرار هنا: المفتاح منشور بطبيعته ولا يملك إلا القراءة والمزامنة المشفرة.
export const CFG={
  name:'عمدة القانون',
  api:'https://oygngvytknpcysuqihzv.supabase.co',
  key:'sb_publishable_DtyhSHkCOubWbUXzK4fwVw_G9UtUkWu',
  // نماذج مفتوحة المصدر بلا حساب، للتجربة فقط: الحد الفعلي طلب واحد في السنة لكل نموذج من كل عنوان إنترنت (قيس في 28 ديسمبر 2026)
  ai:'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1',
  // طريق بديل إن منع المتصفح الاتصال المباشر
  proxy:'/api/ai',
  rpm:2
};
/** خدمات يضيف المستخدم مفتاحه المجاني لها. eye: يقرأ الصور. */
export const FREE={name:'Google',model:'gemma-4-31b-it',label:'Gemma 4 31B',base:'https://generativelanguage.googleapis.com/v1beta/openai',keys:'https://aistudio.google.com/apikey',eye:1};
/** النماذج: كلها منشورة الأوزان. eye يقرأ الصور. */
export const MODELS={
  deepseek:{id:'DeepSeek-V4.1-Flash-1017',n:'DeepSeek V4.1 Flash',eye:1},
  qwenL:{id:'Qwen3.5-397B-A17B',n:'Qwen3.5 397B',eye:1},
  gemma:{id:'gemma-4-26b-a4b',n:'Gemma 4 26B',eye:1},
  qwen38:{id:'Qwen3.8-27B',n:'Qwen3.8 27B',eye:1},
  qwen36:{id:'Qwen3.6-27B',n:'Qwen3.6 27B',eye:1},
  qwenM:{id:'qwen3.6-35b-a3b',n:'Qwen3.6 35B',eye:1},
  gptoss:{id:'gpt-oss-120b',n:'gpt-oss 120B'},
  mistral:{id:'Mistral-Small-3.2-24B-Instruct-2506',n:'Mistral Small 3.2',eye:1},
  qwenVL:{id:'Qwen2.5-VL-72B-Instruct',n:'Qwen2.5 VL 72B',eye:1}
};
/** ترتيب النماذج لكل وكيل. أول نموذج متاح يعمل، وإن بلغ حده انتقل العمل إلى التالي.
    الترتيب من تجربة فعلية في 28 ديسمبر 2026. لا يوجد Llama 3.3 هنا لأنه أخطأ في حساب سقوط دعوى التعويض (مادة 172 مدني).
    Qwen3.8 يقرأ الصور فقط: الخدمة لا تقبل منه بلا حساب نصًا يزيد على ألف حرف. */
export const TEAM={
  research:['deepseek','qwen36','gptoss','qwenM','gemma','mistral','qwenL'],
  reverse:['gptoss','qwen36','deepseek','qwenM','qwenL','gemma'],
  write:['deepseek','gemma','qwen36','qwenM','qwenL','gptoss','mistral'],
  review:['gemma','deepseek','qwenM','gptoss','qwen36'],
  // الدردشة والإجابة السريعة لكل زائر بلا مفتاح: Qwen3.8 يقبل طلبين في الدقيقة، بحد ألف حرف للرسالة و500 وحدة للرد كله، فلا يُطلب منه تفكير مسبق (قيس في 28 ديسمبر 2026)
  chat:['qwen38'],
  quick:['qwen38'],
  terms:['qwen38'],
  see:['qwenVL','qwenL','gemma','qwen38','deepseek','qwen36','mistral'],
  hear:'whisper-large-v3'
};
