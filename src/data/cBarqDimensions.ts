/**
 * C-BARQ 14 核心行為子量表（對齊 Penn Vet CIAS 心理測量架構）。
 * @see Doc/C-BARQ Dataset Research Inquiry.pdf
 */

export type CBarqDimensionKey =
  | 'stranger_directed_aggression'
  | 'owner_directed_aggression'
  | 'dog_directed_aggression'
  | 'dog_rivalry'
  | 'stranger_directed_fear'
  | 'nonsocial_fear'
  | 'dog_fear'
  | 'separation_related_problems'
  | 'attachment_attention_seeking'
  | 'trainability'
  | 'chasing'
  | 'excitability'
  | 'touch_sensitivity'
  | 'energy_level';

export type CBarqDimensionGroup = 'aggression' | 'fear' | 'temperament';

export type CBarqDimensionMeta = {
  key: CBarqDimensionKey;
  labelZh: string;
  group: CBarqDimensionGroup;
  /** 操作定義摘要 */
  definitionZh: string;
  /** 對應 assessment_record 欄位（僅 Phase 1 七維） */
  dbColumn?: string;
};

export const C_BARQ_DIMENSIONS: CBarqDimensionMeta[] = [
  {
    key: 'stranger_directed_aggression',
    labelZh: '陌生人攻擊性',
    group: 'aggression',
    definitionZh: '對接近狗或領地的陌生人表現威脅或攻擊。',
    dbColumn: 'strangeraggr',
  },
  {
    key: 'owner_directed_aggression',
    labelZh: '飼主攻擊性',
    group: 'aggression',
    definitionZh: '被挑釁、食物／玩具被沒收或被責罵時對家人的敵意。',
    dbColumn: 'owneraggr',
  },
  {
    key: 'dog_directed_aggression',
    labelZh: '對犬攻擊性',
    group: 'aggression',
    definitionZh: '陌生犬隻接近時的攻擊或威脅反應。',
    dbColumn: 'dogaggr',
  },
  {
    key: 'dog_rivalry',
    labelZh: '犬隻競爭',
    group: 'aggression',
    definitionZh: '對同住犬隻在資源、注意力或空間上的攻擊性。',
  },
  {
    key: 'stranger_directed_fear',
    labelZh: '陌生人恐懼',
    group: 'fear',
    definitionZh: '被陌生人接近、注視或觸碰時的恐懼或警戒。',
  },
  {
    key: 'nonsocial_fear',
    labelZh: '非社交恐懼',
    group: 'fear',
    definitionZh: '對噪音、交通、吸塵器或陌生環境的恐懼。',
  },
  {
    key: 'dog_fear',
    labelZh: '對犬恐懼',
    group: 'fear',
    definitionZh: '面對陌生犬隻時的恐懼或退避。',
    dbColumn: 'dogfear',
  },
  {
    key: 'separation_related_problems',
    labelZh: '分離相關問題',
    group: 'fear',
    definitionZh: '與飼主分離時的焦慮、吠叫、破壞或排泄異常。',
    dbColumn: 'sepprobs',
  },
  {
    key: 'attachment_attention_seeking',
    labelZh: '依戀／尋求關注',
    group: 'temperament',
    definitionZh: '尾隨、推挤或持續尋求身體接觸與關注。',
    dbColumn: 'attachatten',
  },
  {
    key: 'trainability',
    labelZh: '可訓練性',
    group: 'temperament',
    definitionZh: '服從指令、學習新任務與抗干擾能力（含反向計分題）。',
  },
  {
    key: 'chasing',
    labelZh: '追逐傾向',
    group: 'temperament',
    definitionZh: '追逐貓、鳥、松鼠等移動獵物的頻率。',
  },
  {
    key: 'excitability',
    labelZh: '興奮性',
    group: 'temperament',
    definitionZh: '對門鈴、回家或出門等事件的過度興奮反應。',
    dbColumn: 'excitability',
  },
  {
    key: 'touch_sensitivity',
    labelZh: '觸覺敏感度',
    group: 'fear',
    definitionZh: '剪指甲、洗澡、梳毛或獸醫觸診時的恐懼或攻擊。',
  },
  {
    key: 'energy_level',
    labelZh: '活力／活動量',
    group: 'temperament',
    definitionZh: '整體玩耍頻率、幼犬般行為與精力充沛程度。',
  },
];

export const C_BARQ_DIMENSION_LABEL_ZH: Record<CBarqDimensionKey, string> =
  Object.fromEntries(
    C_BARQ_DIMENSIONS.map((d) => [d.key, d.labelZh]),
  ) as Record<CBarqDimensionKey, string>;

export const C_BARQ_DB_COLUMN: Partial<Record<CBarqDimensionKey, string>> =
  Object.fromEntries(
    C_BARQ_DIMENSIONS.filter((d) => d.dbColumn).map((d) => [
      d.key,
      d.dbColumn,
    ]),
  ) as Partial<Record<CBarqDimensionKey, string>>;

export const C_BARQ_GROUP_LABEL_ZH: Record<CBarqDimensionGroup, string> = {
  aggression: '攻擊性相關',
  fear: '恐懼與焦慮',
  temperament: '氣質與活動',
};
