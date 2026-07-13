/**
 * AnimaLink C-BARQ 情境問卷：日常情境 A–D 選項 → 14 子量表 Likert 信號計分。
 * 對齊 Penn Vet C-BARQ 心理測量架構；選項為具體行為描述，降低主觀偏差。
 */

import type { CBarqDimensionKey } from '@/data/cBarqDimensions';
import type { ScenarioDimensionSignals } from '@/lib/assessment/applyScenarioSignals';

export type { CBarqDimensionKey } from '@/data/cBarqDimensions';
export {
  C_BARQ_DB_COLUMN,
  C_BARQ_DIMENSION_LABEL_ZH,
  C_BARQ_DIMENSIONS,
} from '@/data/cBarqDimensions';

export type ScenarioOptionKey = 'A' | 'B' | 'C' | 'D';

export type CBarqOption = {
  key?: ScenarioOptionKey;
  label: string;
  /** 0–3 對應 A–D，供 assessment_response 儲存 */
  value: number;
  /** 情境選項對子量表的內部計分信號 */
  signals?: ScenarioDimensionSignals;
};

export type CBarqQuestion = {
  id: string;
  text: string;
  options: CBarqOption[];
  isIntro?: boolean;
  /** @deprecated 情境題改用 options[].signals */
  dimension?: CBarqDimensionKey | null;
  weight?: number;
  reverseScore?: boolean;
};

function opt(
  key: ScenarioOptionKey,
  label: string,
  signals: ScenarioDimensionSignals,
): CBarqOption {
  const value = { A: 0, B: 1, C: 2, D: 3 }[key];
  return { key, label, value, signals };
}

export const C_BARQ_QUESTIONS: CBarqQuestion[] = [
  {
    id: 'intro',
    text:
      '接下來是 PET-MBTI 行為評估。請依「過去幾個月」最常出現的狀況，選擇最貼近的一個日常情境答案。',
    isIntro: true,
    options: [{ label: '了解，開始作答', value: 0 }],
  },
  {
    id: 'q_doorbell',
    text: '情境 1：門鈴突然響起時，狗狗的第一反應是？',
    options: [
      opt('A', '衝到門口狂吠，身體前傾像在守衛家門', {
        stranger_directed_aggression: 4,
        excitability: 4,
        nonsocial_fear: 2,
        energy_level: 4,
      }),
      opt('B', '興奮地跑到門口，搖尾巴、轉圈期待有人來', {
        excitability: 4,
        attachment_attention_seeking: 3,
        stranger_directed_fear: 0,
        energy_level: 4,
        stranger_directed_aggression: 0,
      }),
      opt('C', '抬頭看一眼，然後繼續趴著睡覺或躺著不動', {
        energy_level: 1,
        excitability: 0,
        attachment_attention_seeking: 1,
        stranger_directed_aggression: 0,
      }),
      opt('D', '立刻躲到沙發下、床底或緊貼你身邊', {
        stranger_directed_fear: 4,
        nonsocial_fear: 3,
        attachment_attention_seeking: 4,
        dog_fear: 2,
      }),
    ],
  },
  {
    id: 'q_dog_park',
    text: '情境 2：在狗狗公園，一隻陌生的熱情大狗朝牠跑過來，牠通常會？',
    options: [
      opt('A', '馬上蹲下前半身、搖尾巴，準備一起玩', {
        dog_fear: 0,
        dog_directed_aggression: 0,
        energy_level: 4,
        excitability: 3,
      }),
      opt('B', '僵住不動，或迅速躲到你腿後面', {
        dog_fear: 4,
        stranger_directed_fear: 2,
        dog_directed_aggression: 0,
      }),
      opt('C', '發出低吼、豎毛或吠叫，要對方別靠太近', {
        dog_directed_aggression: 4,
        dog_rivalry: 3,
        stranger_directed_aggression: 2,
      }),
      opt('D', '完全不理會，繼續專心聞自己的草地', {
        attachment_attention_seeking: 1,
        energy_level: 2,
        dog_fear: 1,
        trainability: 2,
      }),
    ],
  },
  {
    id: 'q_resource',
    text: '情境 3：你從牠嘴裡拿走正在啃的骨頭、玩具，或牠正在吃的碗時，牠會？',
    options: [
      opt('A', '低吼、齜牙，身體壓住物品不讓你靠近', {
        owner_directed_aggression: 4,
        dog_rivalry: 3,
      }),
      opt('B', '不太情願，但聽指令後會鬆口', {
        owner_directed_aggression: 2,
        trainability: 3,
      }),
      opt('C', '主動鬆口，或等你放下替代品才繼續', {
        owner_directed_aggression: 0,
        trainability: 4,
      }),
      opt('D', '完全不在意，你拿走就拿走', {
        owner_directed_aggression: 0,
        attachment_attention_seeking: 1,
        trainability: 3,
      }),
    ],
  },
  {
    id: 'q_departure',
    text: '情境 4：你出門上班，關上大門後牠獨處的頭 30 分鐘，最常見的是？',
    options: [
      opt('A', '持續吠叫、抓門或啃門框，直到你回來', {
        separation_related_problems: 4,
        attachment_attention_seeking: 4,
        excitability: 3,
      }),
      opt('B', '在門口徘徊、哼唧，偶爾吠幾聲', {
        separation_related_problems: 3,
        attachment_attention_seeking: 3,
      }),
      opt('C', '找個角落睡覺，或玩自己的玩具', {
        separation_related_problems: 1,
        attachment_attention_seeking: 2,
        energy_level: 2,
      }),
      opt('D', '像平常一樣吃喝、睡覺，幾乎沒有異常', {
        separation_related_problems: 0,
        attachment_attention_seeking: 1,
      }),
    ],
  },
  {
    id: 'q_follow_owner',
    text: '情境 5：你在客廳看電視，起身去廚房倒水，牠通常？',
    options: [
      opt('A', '立刻跟著你，寸步不離，還會用鼻子頂你', {
        attachment_attention_seeking: 4,
        separation_related_problems: 2,
      }),
      opt('B', '抬頭看一下，確定你還在家就繼續躺著', {
        attachment_attention_seeking: 2,
        separation_related_problems: 1,
      }),
      opt('C', '完全沒反應，繼續睡覺或自己玩', {
        attachment_attention_seeking: 0,
        energy_level: 1,
      }),
      opt('D', '先焦慮地跟一段，確認你會回來才停下', {
        attachment_attention_seeking: 3,
        separation_related_problems: 3,
        stranger_directed_fear: 2,
      }),
    ],
  },
  {
    id: 'q_training',
    text: '情境 6：户外散步時，你在空曠處喊「坐」「過來」，牠通常？',
    options: [
      opt('A', '幾乎馬上照做，即使旁邊有路人經過', {
        trainability: 4,
        energy_level: 3,
      }),
      opt('B', '要叫第二遍，或看你有沒有零食才配合', {
        trainability: 2,
        attachment_attention_seeking: 2,
      }),
      opt('C', '被蝴蝶、味道或聲音吸引，假裝沒聽到', {
        trainability: 1,
        chasing: 3,
        excitability: 3,
      }),
      opt('D', '自己決定要不要理你，常常直接走開', {
        trainability: 0,
        attachment_attention_seeking: 0,
        energy_level: 3,
      }),
    ],
  },
  {
    id: 'q_noise',
    text: '情境 7：窗外突然打雷，或家裡吸塵器、吹風機運轉時，牠會？',
    options: [
      opt('A', '嚇到發抖、躲起來，或不停喘氣流口水', {
        nonsocial_fear: 4,
        touch_sensitivity: 3,
        stranger_directed_fear: 2,
      }),
      opt('B', '緊張地跟著你，需要你安撫才平靜', {
        nonsocial_fear: 3,
        attachment_attention_seeking: 3,
      }),
      opt('C', '耳朵豎起、看一眼，但很快恢復平常', {
        nonsocial_fear: 1,
        excitability: 2,
      }),
      opt('D', '完全無動於衷，繼續做原本的事', {
        nonsocial_fear: 0,
        touch_sensitivity: 0,
      }),
    ],
  },
  {
    id: 'q_stranger_pet',
    text: '情境 8：電梯裡，陌生鄰居彎腰伸手想摸牠的頭，牠會？',
    options: [
      opt('A', '主動湊上去讓人摸，尾巴搖很快', {
        stranger_directed_fear: 0,
        stranger_directed_aggression: 0,
        excitability: 3,
      }),
      opt('B', '身體往後縮、轉頭避開，但不攻擊', {
        stranger_directed_fear: 3,
        stranger_directed_aggression: 0,
      }),
      opt('C', '吠叫或露出牙齒，要對方退後', {
        stranger_directed_aggression: 4,
        stranger_directed_fear: 2,
      }),
      opt('D', '躲到你身後，身體貼著你的腿', {
        stranger_directed_fear: 4,
        attachment_attention_seeking: 3,
      }),
    ],
  },
  {
    id: 'q_visitor_dog',
    text: '情境 9：有訪客牽著狗在門外等候，你打開大門時，牠會？',
    options: [
      opt('A', '衝到門口對人狗吠叫，不讓對方進來', {
        stranger_directed_aggression: 4,
        dog_directed_aggression: 3,
        excitability: 4,
      }),
      opt('B', '興奮地跳、搖尾巴，想聞對方和狗', {
        stranger_directed_aggression: 0,
        dog_fear: 0,
        excitability: 4,
        energy_level: 4,
      }),
      opt('C', '躲在屋內深處，不敢靠近門口', {
        stranger_directed_fear: 4,
        dog_fear: 3,
        stranger_directed_aggression: 0,
      }),
      opt('D', '冷靜坐在你身旁，等對方進來才慢慢靠近', {
        stranger_directed_aggression: 1,
        stranger_directed_fear: 1,
        trainability: 3,
      }),
    ],
  },
  {
    id: 'q_grooming',
    text: '情境 10：要幫牠剪指甲、梳毛或擦腳，牠通常？',
    options: [
      opt('A', '掙扎、吠叫或咬梳子，很難完成', {
        touch_sensitivity: 4,
        owner_directed_aggression: 2,
      }),
      opt('B', '緊張但忍著，需要零食轉移注意力', {
        touch_sensitivity: 3,
        trainability: 2,
      }),
      opt('C', '有點不耐煩，但配合幾分鐘就結束', {
        touch_sensitivity: 2,
        trainability: 3,
      }),
      opt('D', '躺好任你處理，像例行公事一樣', {
        touch_sensitivity: 0,
        trainability: 4,
      }),
    ],
  },
  {
    id: 'q_chase',
    text: '情境 11：散步時，松鼠、貓咪或腳踏車突然從旁邊竄過，牠會？',
    options: [
      opt('A', '爆衝想追，拉緊牽繩也拉不住', {
        chasing: 4,
        energy_level: 4,
        excitability: 4,
      }),
      opt('B', '耳朵豎起、身體前傾，但還能聽你制止', {
        chasing: 3,
        trainability: 3,
        excitability: 3,
      }),
      opt('C', '看一眼就繼續走，偶爾聞聞味道', {
        chasing: 1,
        energy_level: 2,
      }),
      opt('D', '完全沒興趣，連頭都不抬', {
        chasing: 0,
        energy_level: 1,
      }),
    ],
  },
  {
    id: 'q_rivalry',
    text: '情境 12：若家有第二隻狗（或常見的狗朋友），你單手摸另一隻時，牠會？',
    options: [
      opt('A', '擠進來、推開另一隻，或低吼警告', {
        dog_rivalry: 4,
        attachment_attention_seeking: 4,
      }),
      opt('B', '在旁邊焦急轉圈、用鼻子頂你要關注', {
        dog_rivalry: 2,
        attachment_attention_seeking: 3,
      }),
      opt('C', '看一眼就去做自己的事', {
        dog_rivalry: 0,
        attachment_attention_seeking: 1,
      }),
      opt('D', '若僅單犬飼養：公園裡另一隻狗靠近你時，牠會護著你或擋在中間', {
        dog_rivalry: 3,
        dog_directed_aggression: 2,
        attachment_attention_seeking: 3,
      }),
    ],
  },
  {
    id: 'q_morning_energy',
    text: '情境 13：週末早上，你還沒說「散步」，牠在客廳的狀態通常是？',
    options: [
      opt('A', '叼著牽繩、拍門或來回跑，等不及要出門', {
        energy_level: 4,
        excitability: 4,
        attachment_attention_seeking: 3,
      }),
      opt('B', '醒著玩玩具或找你互動，精神不錯', {
        energy_level: 3,
        excitability: 3,
      }),
      opt('C', '懶洋洋趴著，你叫才慢慢起身', {
        energy_level: 2,
        excitability: 1,
      }),
      opt('D', '還在睡，除非聞到食物才睜眼', {
        energy_level: 1,
        excitability: 0,
      }),
    ],
  },
  {
    id: 'q_walk_distraction',
    text: '情境 14：散步時每個路口、每一叢草，牠都要停下來聞很久，你喊牠繼續走時？',
    options: [
      opt('A', '幾乎不理你，鼻子貼地聞個不停', {
        chasing: 2,
        trainability: 0,
        energy_level: 3,
      }),
      opt('B', '聞一陣子才肯跟上，常要拉牽繩', {
        trainability: 1,
        chasing: 2,
        excitability: 2,
      }),
      opt('C', '聞幾秒就抬頭看你，等你說可以再走', {
        trainability: 3,
        attachment_attention_seeking: 2,
      }),
      opt('D', '很少駐足，主要跟著你的步伐走', {
        trainability: 4,
        chasing: 0,
        attachment_attention_seeking: 2,
      }),
    ],
  },
];

export const C_BARQ_SCORING_QUESTIONS = C_BARQ_QUESTIONS.filter((q) => !q.isIntro);

export function isScenarioQuestion(question: CBarqQuestion): boolean {
  return question.options.some((o) => o.signals != null);
}

export function formatScenarioAnswerLabel(option: CBarqOption): string {
  if (option.key) return `${option.key}. ${option.label}`;
  return option.label;
}
