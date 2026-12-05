/* شخصيات مسرح القراقوز: شكل وصوت ثابتان لكل دور (بزيّ جزائري) */
const Cast = (() => {
  // [الاسم بالعربية، وصف الدور للنموذج، قالب الشكل، الصوت الافتراضي، أسلوب الأداء بالإنجليزية]
  const ROLES = {
    qaraqouz: ['قراقوز', 'البطل: فقير شاطر ساخر خفيف الظل، يخدع الأقوياء بالحيلة والكلام ويقع أحياناً في مقالبه', { gender: 'male', age: 'adult', build: 'thin', skin: 'tan', outfit: '#2f7f6a', accent: '#f2c14e', headwear: 'chechia', beard: 'mustache', nose: 'big', garb: 'vest', cloak: '#7a2a30' }, 'Puck', 'a mischievous, sarcastic, high-energy comic puppet voice, fast and playful, slightly nasal'],
    aiwaz: ['عيواظ', 'صديق قراقوز: طيب ساذج كسول أكول يصدّق كل شيء', { gender: 'male', age: 'adult', build: 'fat', skin: 'light', outfit: '#b5651d', accent: '#c8453a', headwear: 'burnousHood', garb: 'burnous', cloak: '#f1ece0', beard: 'short', nose: 'big' }, 'Algenib', 'a slow, dim-witted, good-natured deep gruff voice, naive and sleepy'],
    qadi: ['القاضي', 'قاضٍ وقور متكلف، حكمه يُخدع بسهولة', { gender: 'male', age: 'old', build: 'normal', skin: 'tan', outfit: '#6b3fa0', accent: '#f4f1ea', headwear: 'turban', beard: 'long', garb: 'vest', cloak: '#3a2a6a' }, 'Charon', 'a solemn, pompous old judge voice, slow and weighty'],
    bey: ['الباي', 'حاكم متكبر يأمر وينهى ويحب المديح', { gender: 'male', age: 'adult', build: 'fat', skin: 'light', outfit: '#a62b32', accent: '#f2c14e', headwear: 'crown', beard: 'short', garb: 'vest', cloak: '#6a1a20' }, 'Orus', 'an arrogant, commanding ruler voice, booming and proud'],
    merchant: ['التاجر', 'تاجر جشع أو بخيل يحب المال والمساومة', { gender: 'male', age: 'adult', build: 'fat', skin: 'tan', outfit: '#8a5a2b', accent: '#f2c14e', headwear: 'taqiyah', beard: 'short', nose: 'big', garb: 'vest', cloak: '#4a2a12' }, 'Fenrir', 'a greedy, fast-talking merchant voice, haggling and excitable'],
    wife: ['الزوجة', 'امرأة حادة اللسان وأذكى من زوجها', { gender: 'female', age: 'adult', build: 'normal', skin: 'light', outfit: '#b0306a', accent: '#2e8b57', headwear: 'mendil' }, 'Kore', 'a sharp, feisty, quick-tongued woman voice'],
    granny: ['العجوز', 'جدة أو حماة ثرثارة تتدخل في كل شيء', { gender: 'female', age: 'old', build: 'normal', skin: 'tan', outfit: '#4a4a6a', accent: '#c8453a', headwear: 'mendil' }, 'Gacrux', 'an old, raspy, chatty grandmother voice'],
    chaouch: ['الشاوش', 'حارس متعجرف يظن نفسه مهماً', { gender: 'male', age: 'adult', build: 'normal', skin: 'dark', outfit: '#2f6f4a', accent: '#f2c14e', headwear: 'cap', beard: 'mustache', garb: 'vest', cloak: '#1f4a30' }, 'Alnilam', 'a stern, bossy guard voice, short and sharp'],
    jinn: ['العفريت', 'عفريت ضخم مخيف لكنه أحمق يُخدع بسهولة', { gender: 'male', age: 'adult', build: 'fat', skin: '#7fbf8a', outfit: '#6b3fa0', accent: '#d9323d', headwear: 'turban', nose: 'big' }, 'Rasalgethi', 'a huge booming echoing monster voice, deep and theatrical'],
    child: ['الطفل', 'طفل شقي فضولي', { gender: 'male', age: 'child', build: 'normal', skin: 'tan', outfit: '#3a8f4a', accent: '#c8453a', headwear: 'cap' }, 'Leda', 'a cheeky young child voice, curious and bright'],
    farmer: ['الفلاح', 'فلاح بسيط طيب القلب', { gender: 'male', age: 'adult', build: 'normal', skin: 'brown', outfit: '#8a6a3a', accent: '#c8453a', headwear: 'straw', beard: 'short', garb: 'vest', cloak: '#5a3a1a' }, 'Umbriel', 'a calm, earthy rural voice, warm and simple'],
    donkey: ['الحمار', 'حمار ناطق ظريف', { species: 'donkey', outfit: '#6b3fa0', accent: '#e0508a' }, 'Sadachbia', 'a comic braying donkey voice, goofy and lively'],
    cat: ['القط', 'قط ماكر', { species: 'cat', outfit: '#b0306a', accent: '#f2c14e' }, 'Zephyr', 'a smooth, sly cat voice, purring and clever'],
  };
  const ids = Object.keys(ROLES);
  const roleName = r => ROLES[r]?.[0] || r;
  function build(role, id, name) {
    const R = ROLES[role] || ROLES.qaraqouz;
    return { id, role: ROLES[role] ? role : 'qaraqouz', name: name || R[0], hairColor: '#2a1a12', glasses: false, ...R[2] };
  }
  const voiceOf = (S, role) => (S.roleVoices && S.roleVoices[role]) || ROLES[role]?.[3] || 'Kore';
  const styleOf = role => ROLES[role]?.[4] || '';
  return { ROLES, ids, roleName, build, voiceOf, styleOf };
})();
