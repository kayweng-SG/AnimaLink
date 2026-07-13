import { POOP_MOODS } from '@/data/trackingFormOptions';
import { parsePoopMoodId } from '@/lib/tracking/poopFormState';

export type PoopMoodNarrative = {
  action: string;
  process: string;
  insight: string;
  urgentCare?: boolean;
};

export const POOP_MOOD_NARRATIVES: Record<
  (typeof POOP_MOODS)[number]['id'],
  PoopMoodNarrative
> = {
  smooth: {
    action:
      '狗狗繞幾圈定位後，迅速擺好姿勢，通常是微蹲或標準拱背。',
    process:
      '幾乎在定位後的 5 到 10 秒內就順暢排出，過程一氣呵成，沒有任何猶豫或中斷。',
    insight:
      '排便後立刻輕鬆站起，甚至會開心地踢踢腿或小跑步。這代表腸道蠕動完美，便便軟硬適中，對狗狗來說毫無負擔。',
  },
  brewing: {
    action:
      '需要比較長的嗅聞與醞釀時間，定位後拱背預備。',
    process:
      '蹲好姿態後，需要稍微吐氣、稍微用力，大約 10 到 30 秒，便便隨後順利排出。',
    insight:
      '這是普遍常見的健康狀態。雖然不像第一階段那樣秒出，但只要維持規律的節奏，且狗狗在用力時沒有表現出不適，都屬於正常的排便進程。',
  },
  tenesmus: {
    action:
      '蹲下去嘗試排便，起立走幾步後，立刻又重新蹲下，這個動作會反覆 2 到 3 次以上。',
    process:
      '每次蹲下都顯得有點吃力，但只能排出少許濕軟的便便或黏液，甚至最後幾次只做出擠壓動作卻什麼都沒有。',
    insight:
      '醫學上稱作里急後重。這通常不是便秘，反而常出現在腸胃發炎、拉肚子或直腸受到刺激時，讓狗狗一直產生直腸有東西、想排便的錯覺。',
  },
  constipation: {
    action:
      '身體弓得非常緊，四肢緊緊抓地，有時甚至因為過度用力而身體微微發抖。',
    process:
      '狗狗維持蹲姿很長時間，超過 1 分鐘，中途需要換氣、極度用力，最後才勉強擠出幾顆乾硬的羊便便或一小段乾結的糞便。',
    insight:
      '這是典型的輕度到中度便秘。代表糞便在腸道停留太久、水分被吸乾。狗狗這時已經開始感到不舒服，排便對牠們來說變成了一件苦差事。',
  },
  obstruction: {
    action:
      '長時間維持痛苦的拱背微蹲姿勢，屁股不斷緊縮，有時會因為疼痛而發出嗚嗚的哀鳴聲。',
    process:
      '費了九牛二虎之力，卻完全無法排出任何東西，或者只擠出一點點帶血的黏液。最後狗狗會因為太累或太痛而放棄，垂著尾巴走開。',
    insight:
      '這是嚴重的便秘或腸道阻塞，例如誤食異物、巨結腸症或攝護腺腫大壓迫。如果狗狗連續整天都處於這種狀態，或伴隨頻繁哀鳴，必須立刻送醫檢查。',
    urgentCare: true,
  },
};

export function getPoopMoodOption(id: string) {
  return POOP_MOODS.find((mood) => mood.id === id);
}

export function getPoopMoodLabel(id: string | null | undefined): string | null {
  const parsed = parsePoopMoodId(id);
  if (!parsed) return null;
  return getPoopMoodOption(parsed)?.label ?? null;
}

export function getPoopMoodNarrative(
  id: string | null | undefined,
): PoopMoodNarrative | null {
  if (!id) return null;
  return POOP_MOOD_NARRATIVES[id as keyof typeof POOP_MOOD_NARRATIVES] ?? null;
}
