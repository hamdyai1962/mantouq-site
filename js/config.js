// كل ما يتغير بين نسخة وأخرى في مكان واحد. لا أسرار هنا: المفتاح منشور بطبيعته ولا يملك إلا القراءة والمزامنة المشفرة.
export const CFG={
  name:'عمدة القانون',
  api:'https://oygngvytknpcysuqihzv.supabase.co',
  key:'sb_publishable_DtyhSHkCOubWbUXzK4fwVw_G9UtUkWu',
  // خدمة نماذج مفتوحة المصدر بلا حساب ولا مفتاح. الحد: طلبان في الدقيقة لكل نموذج من كل جهاز
  ai:'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1',
  // طريق بديل إن منع المتصفح الاتصال المباشر
  proxy:'/api/ai',
  rpm:2
};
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
    الترتيب من تجربة فعلية في 28 ديسمبر 2026. لا يوجد Llama 3.3 هنا لأنه أخطأ في حساب سقوط دعوى التعويض (مادة 172 مدني). */
export const TEAM={
  research:['qwen38','deepseek','qwen36','gptoss','qwenM','gemma','mistral','qwenL'],
  reverse:['gptoss','qwen38','qwen36','deepseek','qwenM','qwenL','gemma'],
  write:['deepseek','qwen38','gemma','qwen36','qwenM','qwenL','gptoss','mistral'],
  review:['gemma','qwen38','deepseek','qwenM','gptoss','qwen36'],
  see:['qwenVL','qwenL','gemma','qwen38','deepseek','qwen36','mistral'],
  hear:'whisper-large-v3'
};
