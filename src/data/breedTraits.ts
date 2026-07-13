import {
  BREED_DICTIONARY,
  getBreedById,
  getBreedIdByLabel,
  type BreedOption,
} from '@/data/breedOptions';

export type BreedTraitSection = {
  title: string;
  body: string;
};

export type BreedTraitsProfile = {
  breedId: string;
  breedLabel: string;
  group: string;
  sections: BreedTraitSection[];
};

type TraitTemplate = {
  temperament: string;
  activity: string;
  grooming: string;
  health: string;
};

const GROUP_TRAIT_TEMPLATES: Record<string, TraitTemplate> = {
  小型犬: {
    temperament:
      '多數小型犬對飼主黏度高、警覺性佳，容易對門鈴或陌生動靜發出反應；早期社會化有助於降低過度吠叫與緊張。',
    activity:
      '每日 30–45 分鐘分段活動即可，包含散步與嗅聞遊戲；避免長時間高強度跳躍以保護關節。',
    grooming:
      '依被毛長短定期梳毛；小型犬牙齒與淚痕較需留意，建議建立固定清潔習慣。',
    health:
      '常見議題包含牙周病、膝蓋骨異位與體重過重；維持理想體重可顯著降低關節負擔。',
  },
  中型犬: {
    temperament:
      '個性跨度大，多兼具陪伴與工作本能；穩定作息與充足心智刺激能減少無聊造成的破壞行為。',
    activity:
      '建議每日 45–75 分鐘活動，混合散步、訓練與嗅聞任務；工作犬系需更高心智挑戰。',
    grooming:
      '每週梳毛 2–3 次，換毛季增加頻率；活動後檢查腳掌與耳部，特別是垂耳品種。',
    health:
      '注意體重管理、髖關節與皮膚過敏；定期健檢可提早發現甲狀腺或腸胃敏感問題。',
  },
  大型犬: {
    temperament:
      '多數大型犬外表穩重，但仍需一致界線與正向訓練；幼年期社交與牽繩禮儀尤為重要。',
    activity:
      '每日 60–90 分鐘以上活動量較合適，避免幼犬過度跑步；成年後可加入游泳等低衝擊運動。',
    grooming:
      '被毛與指甲生長較快，需規律修剪；大型犬洗澡與耳道清潔建議固定週期進行。',
    health:
      '髖肘關節發育、胃扭轉風險與心臟問題較受關注；避免飯後劇烈運動並控制進食速度。',
  },
  混種: {
    temperament:
      '混種犬個性多元，常兼具適應力與親人特質；觀察個體實際反應比血統標籤更重要。',
    activity:
      '依體型與精力調整，從每日散步加上嗅聞、益智玩具開始，再逐步增加強度。',
    grooming:
      '依實際被毛狀態調整梳毛頻率；新環境或換毛季可加強皮膚與被毛檢查。',
    health:
      '混種犬整體基因多樣性較高，但仍需預防注射、寄生蟲防治與年度健檢。',
  },
  其他: {
    temperament:
      '建議持續觀察個體在陌生環境、噪音與分離情境的反應，並以漸進式社會化建立安全感。',
    activity:
      '從規律散步與嗅聞探索著手，依體能與年齡調整時長，避免一次過度疲勞。',
    grooming:
      '建立基礎梳毛、清潔耳朵與修剪指甲的固定週期，及早發現皮膚異常。',
    health:
      '完成核心疫苗與驅蟲，依獸醫建議安排年度健檢與口腔檢查。',
  },
};

const BREED_SPECIFIC_TRAITS: Partial<Record<string, TraitTemplate>> = {
  taiwan_native: {
    temperament:
      '台灣土狗（台灣犬）警覺性高、護主性強，對熟悉家人溫和，對陌生環境較謹慎；需要穩定領導與充足社會化。',
    activity:
      '中等到偏高活動量，喜歡巡邏與嗅聞；每日固定散步並提供嗅聞任務，可減少焦慮與過度吠叫。',
    grooming:
      '短至中等被毛，掉毛量中等；每週梳毛即可，雨季可加強足部與腹部清潔。',
    health:
      '整體適應力佳，但仍需注意心絲蟲、皮膚炎與體重管理；戶外活動後檢查壁蝨。',
  },
  shiba: {
    temperament:
      '柴犬獨立、潔癖感強，表情豐富但不一定黏人；需要一致規則，避免過度縱容導致固執。',
    activity:
      '活動量中高，喜歡規律散步與探索；心智刺激不足時可能出現固著或逃逸行為。',
    grooming:
      '雙層被毛換毛期掉毛明顯，需密集梳毛；保持乾爽可降低皮膚問題。',
    health:
      '注意過敏、髖關節與體重；避免高溫環境下劇烈運動。',
  },
  golden_retriever: {
    temperament:
      '黃金獵犬友善、穩定，對人與犬社交性佳，常見於治療與陪伴角色；幼犬期需建立咬合力控制。',
    activity:
      '高活動量且愛玩水，建議每日充足運動與撿拾遊戲；缺乏活動易肥胖與焦慮。',
    grooming:
      '長毛需規律梳毛，耳部因垂耳較易潮濕，應定期檢查。',
    health:
      '常見髖關節、肘關節與腫瘤風險；控制體重並安排年度篩檢。',
  },
  labrador: {
    temperament:
      '拉布拉多外向、食慾旺盛、學習快，適合正向訓練；需從小建立等待與放鬆練習。',
    activity:
      '高活動量工作犬，喜歡游泳與檢索；建議結合訓練的運動模式。',
    grooming:
      '短毛易掉毛，換毛季加強梳毛；注意耳道與指甲。',
    health:
      '肥胖、關節與髖關節問題常見；嚴格管理飲食與零食。',
  },
  corgi: {
    temperament:
      '柯基聰明、護家本能強，可能對陌生犬隻較強勢；早期社會化可減少過度吠叫。',
    activity:
      '腿短但精力旺盛，需控制體重並避免過度跳躍樓梯；適合嗅聞與服從訓練。',
    grooming:
      '雙層被毛掉毛明顯，需規律梳毛；保持背部乾爽。',
    health:
      '椎間盤與肥胖風險高，避免肥胖與高衝擊跳躍。',
  },
  poodle: {
    temperament:
      '貴賓犬聰明、學習快，對環境變化敏感；充足互動可避免分離焦慮。',
    activity:
      '活動量中高，喜歡技巧訓練與益智玩具；每日規律運動有助穩定情緒。',
    grooming:
      '卷毛需專業修剪與每日梳毛，否則易打結；耳毛與耳道清潔很重要。',
    health:
      '注意膝蓋骨異位、淚痕與皮膚敏感；定期眼科與關節檢查。',
  },
  husky: {
    temperament:
      '哈士奇友善但自主性高，逃逸與嚎叫傾向需管理；不適合需要極高服從的工作期待。',
    activity:
      '極高活動量，需長時間運動與拉車、跑步等釋放精力；熱帶氣候應避開正午外出。',
    grooming:
      '大量掉毛，換毛季需密集梳毛；不宜在炎熱環境過度活動。',
    health:
      '注意體温調節、眼睛與髖關節；確保充足飲水。',
  },
  french_bulldog: {
    temperament:
      '法鬥黏人、娛樂性高，對熱敏感；適合室內陪伴但需避免孤單過久。',
    activity:
      '低至中等活動量，短時間散步即可；避免高溫與激烈運動。',
    grooming:
      '面部皺褶需定期清潔保持乾燥；短毛易護理。',
    health:
      '呼吸道與散熱能力較弱，嚴防中暑；注意皮膚皺褶炎與脊椎問題。',
  },
  mixed: {
    temperament:
      '米克斯個性差異大，常展現高適應力；以實際行為觀察制定訓練與社交計畫。',
    activity:
      '依體型調整，從嗅聞散步與益智餵食開始，觀察疲勞訊號再調整強度。',
    grooming:
      '依被毛型態彈性調整；混種也可能有雙層毛或卷毛特徵。',
    health:
      '建議完成疫苗、驅蟲與絕育諮詢；依體型安排關節與心臟篩檢。',
  },
  other: {
    temperament:
      '未在字典中的品種，建議記錄個體在噪音、陌生人與分離時的反應，逐步建立安全感。',
    activity:
      '從規律低強度活動開始，依獸醫與行為觀察調整運動計畫。',
    grooming:
      '建立基礎清潔週期，並向獸醫或美容師確認被毛護理需求。',
    health:
      '完成預防保健並保留健康紀錄，方便就醫時提供背景資訊。',
  },
};

function templateToSections(template: TraitTemplate): BreedTraitSection[] {
  return [
    { title: '個性氣質', body: template.temperament },
    { title: '活動需求', body: template.activity },
    { title: '照護重點', body: template.grooming },
    { title: '健康提醒', body: template.health },
  ];
}

function resolveTraitTemplate(breed: BreedOption): TraitTemplate {
  const specific = BREED_SPECIFIC_TRAITS[breed.id];
  if (specific) return specific;

  const group = breed.group ?? '其他';
  return GROUP_TRAIT_TEMPLATES[group] ?? GROUP_TRAIT_TEMPLATES.其他;
}

function buildProfile(breed: BreedOption, labelOverride?: string): BreedTraitsProfile {
  const template = resolveTraitTemplate(breed);
  return {
    breedId: breed.id,
    breedLabel: labelOverride?.trim() || breed.label,
    group: breed.group ?? '其他',
    sections: templateToSections(template),
  };
}

/**
 * 依品種 id 或中文品種名取得犬種特徵說明。
 */
export function getBreedTraitsProfile(
  breedIdOrLabel: string | null | undefined,
  breedLabel?: string | null,
): BreedTraitsProfile {
  const label = breedLabel?.trim() || '';
  let breedId = breedIdOrLabel?.trim() || '';

  if (!breedId && label) {
    breedId = getBreedIdByLabel(label);
  }

  const breed = breedId ? getBreedById(breedId) : undefined;
  if (breed) {
    return buildProfile(breed, label || breed.label);
  }

  if (label) {
    const fallback = BREED_DICTIONARY.find((b) => b.id === 'other')!;
    return buildProfile(fallback, label);
  }

  const unknown = BREED_DICTIONARY.find((b) => b.id === 'other')!;
  return buildProfile(unknown, '未設定品種');
}
