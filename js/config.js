// كل ما يتغير بين نسخة وأخرى في مكان واحد. لا أسرار هنا: المفتاح منشور بطبيعته ولا يملك إلا القراءة والمزامنة المشفرة.
export const CFG={
  name:'حكيم القانون',
  // يصير true بعد تطبيق supabase/migrations/20261229_share_invites.sql ونشر خادم think الجديد معًا
  share:false,
  api:'https://oygngvytknpcysuqihzv.supabase.co',
  key:'sb_publishable_DtyhSHkCOubWbUXzK4fwVw_G9UtUkWu',
  // نماذج مفتوحة المصدر بلا حساب، للتجربة فقط: الحد الفعلي طلب واحد في السنة لكل نموذج من كل عنوان إنترنت (قيس في 28 ديسمبر 2026)
  ai:'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1',
  // طريق بديل إن منع المتصفح الاتصال المباشر
  proxy:'/api/ai',
  rpm:2
};
/** نماذج Google بمفتاح المستخدم. eye: يقرأ الصور. paid: لا توجد له خطة مجانية (راجعت صفحة الأسعار في 28 ديسمبر 2026). */
export const FREE={name:'Google',model:'gemini-helium',label:'Gemini Helium',base:'https://generativelanguage.googleapis.com/v1beta/openai',keys:'https://aistudio.google.com/apikey',eye:1,
  alt:['gemini-4-hydrogen','gemini-3.8-flash','gemma-4-31b-it'],
  models:{'gemini-helium':{n:'Gemini Helium',t:'مجاني وسريع، وبيفكر بعمق'},'gemini-4-neon':{n:'Gemini Neon',t:'أعمق في التحليل، ومحتاج رصيد مدفوع أو رصيد اشتراكك',paid:1,fast:'gemini-helium'},'gemini-4-hydrogen':{n:'Gemini Hydrogen',t:'مجاني'},'gemini-3.8-flash':{n:'Gemini 3.8 Flash',t:'مجاني'},'gemma-4-31b-it':{n:'Gemma 4 31B',t:'مفتوح المصدر'}}};
/** الخدمات. pre: بداية المفتاح فتُعرف الخدمة منه. relay: لا تقبل الاتصال من المتصفح فتمر من خادم الموقع بلا تخزين. paid: لا خطة مجانية.
    جُرّب قبول المتصفح لكل عنوان فعلًا في 28 ديسمبر 2026. */
export const VIA={
  openrouter:{n:'OpenRouter',base:'https://openrouter.ai/api/v1',keys:'https://openrouter.ai/settings/keys',pre:/^sk-or-/},
  google:{n:'Google',base:FREE.base,keys:FREE.keys,pre:/^(?:AIza|AQ\.)/},
  groq:{n:'Groq',base:'https://api.groq.com/openai/v1',keys:'https://console.groq.com/keys',pre:/^gsk_/},
  nvidia:{n:'NVIDIA',base:'https://integrate.api.nvidia.com/v1',keys:'https://build.nvidia.com/settings/api-keys',pre:/^nvapi-/,relay:1},
  zai:{n:'Z.ai',base:'https://api.z.ai/api/paas/v4',keys:'https://z.ai/manage-apikey/apikey-list',pre:/^[0-9a-f]{32}\.\w+$/,relay:1},
  // اشتراك ChatGPT نفسه عن طريق برنامج الموصّل على كمبيوتر المستخدم (connect/omda-connect.mjs)
  plan:{n:'اشتراك ChatGPT',base:'http://127.0.0.1:8765/v1',local:'http://127.0.0.1:8765'},
  openai:{n:'OpenAI',base:'https://api.openai.com/v1',keys:'https://platform.openai.com/api-keys',pre:/^sk-(?:proj|svcacct)-/,paid:1},
  anthropic:{n:'Anthropic',base:'https://api.anthropic.com/v1',keys:'https://platform.claude.com/settings/keys',pre:/^sk-ant-/,paid:1,relay:1},
  deepseek:{n:'DeepSeek',base:'https://api.deepseek.com',keys:'https://platform.deepseek.com/api_keys',paid:1},
  xai:{n:'xAI',base:'https://api.x.ai/v1',keys:'https://console.x.ai',pre:/^xai-/,paid:1},
  moonshot:{n:'Moonshot',base:'https://api.moonshot.ai/v1',keys:'https://platform.moonshot.ai/console/api-keys',paid:1},
  dashscope:{n:'Alibaba Cloud',base:'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',keys:'https://modelstudio.console.alibabacloud.com',paid:1}
};
/** أعضاء مجلس النماذج. ways: الخدمات التي تشغّله بالترتيب، والإصدار الأول لكل منها. c: اسم الشركة في قائمة OpenRouter.
    الإصدارات من قائمة OpenRouter وقائمة NVIDIA في 28 ديسمبر 2026، والمستخدم يغيّرها من الإعدادات. */
export const MEMBERS=[
  {id:'gemini',n:'Gemini',by:'Google',c:'google',ways:{google:'gemini-helium',openrouter:'google/gemini-helium'}},
  {id:'chatgpt',n:'ChatGPT',by:'OpenAI',c:'openai',ways:{plan:'gpt-6.2-sol',openai:'gpt-6.2-sol',openrouter:'openai/gpt-6.2-sol',groq:'openai/gpt-oss-120b'}},
  {id:'claude',n:'Claude',by:'Anthropic',c:'anthropic',ways:{anthropic:'claude-sonnet-5-6',openrouter:'anthropic/claude-sonnet-5.6'}},
  {id:'deepseek',n:'DeepSeek',by:'DeepSeek',c:'deepseek',ways:{deepseek:'deepseek-v4.1-flash',openrouter:'deepseek/deepseek-v4.1-flash'}},
  {id:'glm',n:'GLM',by:'Z.ai',c:'z-ai',ways:{zai:'glm-4.7-flash',nvidia:'z-ai/glm-5.3-flash',openrouter:'z-ai/glm-5.3:free'}},
  {id:'qwen',n:'Qwen',by:'Alibaba',c:'qwen',ways:{groq:'qwen/qwen3.8-27b',dashscope:'qwen4-max',openrouter:'qwen/qwen4-35b-a3b'}},
  {id:'kimi',n:'Kimi',by:'Moonshot',c:'moonshotai',ways:{nvidia:'moonshotai/kimi-k3.1-pro',moonshot:'kimi-k3.1-pro',openrouter:'moonshotai/kimi-k3.1-pro'}},
  {id:'grok',n:'Grok',by:'xAI',c:'x-ai',ways:{xai:'grok-4.7',openrouter:'x-ai/grok-4.7'}},
  {id:'nemotron',n:'Nemotron',by:'NVIDIA',c:'nvidia',ways:{openrouter:'nvidia/nemotron-3-ultra-550b-a55b:free'}},
  {id:'any',n:'نموذج تختاره أنت',by:'أي شركة',c:'',ways:{openrouter:'google/gemma-4-31b-it:free'}}
];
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
