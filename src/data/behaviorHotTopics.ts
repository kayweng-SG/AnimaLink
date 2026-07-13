/** 常見行為問題社群熱度（MVP：營運種子 + 規則排序，後續可接 analytics 聚合） */
export type BehaviorHotTopic = {
  rank: number;
  topicKey: string;
  label: string;
  heatScore: number;
  summary: string;
  knowledgeTopic: string;
};

export const BEHAVIOR_HOT_TOPICS: BehaviorHotTopic[] = [
  {
    rank: 1,
    topicKey: 'separation_anxiety',
    label: '分離焦慮',
    heatScore: 92,
    summary: '獨處時吠叫、破壞或排泄異常，為全站最常討論的行為主題之一。',
    knowledgeTopic: 'emotion_drop',
  },
  {
    rank: 2,
    topicKey: 'leash_reactivity',
    label: '牽繩過度反應',
    heatScore: 86,
    summary: '散步時對人、犬過度興奮或緊張，飼主常尋求脫敏與替代行為策略。',
    knowledgeTopic: 'activity_drop',
  },
  {
    rank: 3,
    topicKey: 'resource_guarding',
    label: '資源守護',
    heatScore: 78,
    summary: '對食物、玩具或空間表現護食／護位，需漸進式脫敏與界線訓練。',
    knowledgeTopic: 'activity_drop',
  },
  {
    rank: 4,
    topicKey: 'night_barking',
    label: '夜間吠叫',
    heatScore: 74,
    summary: '環境噪音或孤單感觸發，常與作息、運動量與安全感有關。',
    knowledgeTopic: 'emotion_drop',
  },
  {
    rank: 5,
    topicKey: 'low_appetite',
    label: '食慾下降',
    heatScore: 69,
    summary: '活動量或情緒變化常伴隨食慾波動；持續超過 24 小時請就醫。',
    knowledgeTopic: 'activity_drop',
  },
  {
    rank: 6,
    topicKey: 'stranger_fear',
    label: '怕生人／怕生犬',
    heatScore: 65,
    summary: '社交化不足或創傷經驗可能加劇；建議低強度、可預測的接觸節奏。',
    knowledgeTopic: 'emotion_drop',
  },
];
