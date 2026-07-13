/**
 * PET-MBTI 16 型人格矩陣（對齊 Doc/16 種 PET-MBTI 的人格矩陣.pdf）
 * 四軸語意鎖定於「寵物」行為特質，禁止用於推斷飼主性格。
 */

export type PetMbtiTribe = 'SJ' | 'SP' | 'NT' | 'NF';

export type PetMbtiTypeCode =
  | 'ESTJ'
  | 'ISTJ'
  | 'ESFJ'
  | 'ISFJ'
  | 'ESTP'
  | 'ISTP'
  | 'ESFP'
  | 'ISFP'
  | 'ENTJ'
  | 'INTJ'
  | 'ENTP'
  | 'INTP'
  | 'ENFJ'
  | 'INFJ'
  | 'ENFP'
  | 'INFP';

export type PetMbtiAxisKey = 'EI' | 'SN' | 'TF' | 'JP';

export type PetMbtiProfileEntry = {
  code: PetMbtiTypeCode;
  tribe: PetMbtiTribe;
  tribeLabelZh: string;
  titleZh: string;
  behavioralTraitsZh: string;
  /** 特質深度解析（2–3 句） */
  deepTraitsZh: string;
  /** 日常可觀察行為（條列） */
  typicalBehaviorsZh: string[];
  /** 照護與互動建議 */
  careTipsZh: string[];
  socialVoiceZh: string;
};

export const PET_MBTI_TRIBE_LABEL_ZH: Record<PetMbtiTribe, string> = {
  SJ: '守護者聯盟',
  SP: '探索者陣線',
  NT: '智慧領袖圈',
  NF: '共情治癒系',
};

export const PET_MBTI_AXIS_LABEL_ZH: Record<
  PetMbtiAxisKey,
  { high: string; low: string; descriptionZh: string }
> = {
  EI: {
    high: 'E 外向奔放',
    low: 'I 內向謹慎',
    descriptionZh: '活力水平與陌生人友善度（C-BARQ）',
  },
  SN: {
    high: 'S 服從常規',
    low: 'N 好奇探索',
    descriptionZh: '訓練可塑性與獵捕本能（C-BARQ）',
  },
  TF: {
    high: 'F 情感共鳴',
    low: 'T 理智獨立',
    descriptionZh: '分離焦慮與依附程度（C-BARQ）',
  },
  JP: {
    high: 'J 領地紀律',
    low: 'P 隨性彈性',
    descriptionZh: '非社會性恐懼與環境適應力（C-BARQ）',
  },
};

export const PET_MBTI_MATRIX: Record<PetMbtiTypeCode, PetMbtiProfileEntry> = {
  ESTJ: {
    code: 'ESTJ',
    tribe: 'SJ',
    tribeLabelZh: PET_MBTI_TRIBE_LABEL_ZH.SJ,
    titleZh: '領地守護霸主',
    behavioralTraitsZh: '護衛本能強，對門外聲音敏感，嚴格遵守家裡的作息。',
    deepTraitsZh:
      '具有強烈的領地意識與責任感，將「守護家庭」視為日常任務。對規律作息高度依賴，環境變動時需要較長適應期，但熟悉後會展現穩定可靠的陪伴特質。',
    typicalBehaviorsZh: [
      '聽到門鈴或腳步聲會先到門口警戒並吠叫',
      '固定時間會催促散步或餵食，作息被打亂時顯得焦躁',
      '對陌生訪客保持距離觀察，確認飼主允許後才放鬆',
    ],
    careTipsZh: [
      '建立可預測的每日作息，減少突發變動帶來的壓力。',
      '訪客進門採「先安靜再社交」儀式，避免強迫近距離互動。',
    ],
    socialVoiceZh:
      '整個家都在我的巡視範圍內！我不是脾氣壞，我只是覺得你們都需要我的保護。',
  },
  ISTJ: {
    code: 'ISTJ',
    tribe: 'SJ',
    tribeLabelZh: PET_MBTI_TRIBE_LABEL_ZH.SJ,
    titleZh: '忠誠冷靜守護者',
    behavioralTraitsZh: '穩定且認主，不隨便親近陌生人，對指令服從度極高。',
    deepTraitsZh:
      '性格內斂而堅定，對認定的飼主展現高度忠誠。不輕易對陌生人敞開，但在安全環境中是非常安靜可靠的伴侶，學習規則後會長期維持。',
    typicalBehaviorsZh: [
      '散步時緊跟飼主身側，較少主動與陌生犬玩耍',
      '指令一旦學會便長期穩定，很少「故意不聽」',
      '陌生環境先觀察再行動，身體語言偏克制',
    ],
    careTipsZh: [
      '給予充分的暖身時間再進入新社交場合。',
      '以一致的正向增強維持已建立的規則，避免頻繁改變指令。',
    ],
    socialVoiceZh: '我不需要很多朋友，我只要確認你在我視線範圍內安全就好。',
  },
  ESFJ: {
    code: 'ESFJ',
    tribe: 'SJ',
    tribeLabelZh: PET_MBTI_TRIBE_LABEL_ZH.SJ,
    titleZh: '熱情公關大使',
    behavioralTraitsZh: '極度親人，喜歡所有人與狗，沒有領地防禦攻擊性。',
    deepTraitsZh:
      '天生社交型性格，將「讓大家開心」視為使命。對人與犬的友善度高，攻擊性低，是家庭聚會與狗公園的氣氛擔當，但過度興奮時需留意界線。',
    typicalBehaviorsZh: [
      '訪客進門時搖尾迎接，主動討摸與嗅聞',
      '狗公園主動邀玩，較少出現資源防衛行為',
      '被忽略時會用身體蹭腿或拿玩具引人注意',
    ],
    careTipsZh: [
      '教導「冷靜迎接」避免跳躍傷人，可用坐好再社交。',
      '確保每日仍有獨處休息時間，避免過度刺激疲勞。',
    ],
    socialVoiceZh: '每一個按門鈴來家裡的人，都是為了來看我的，對吧？',
  },
  ISFJ: {
    code: 'ISFJ',
    tribe: 'SJ',
    tribeLabelZh: PET_MBTI_TRIBE_LABEL_ZH.SJ,
    titleZh: '溫柔靈魂伴侶',
    behavioralTraitsZh: '溫順、安靜、容忍度高，是完美的陪伴犬。',
    deepTraitsZh:
      '情感細膩且容忍度高，偏好和諧安靜的環境。對飼主情緒變化敏感，常以安靜依偎回應，是低衝突、高陪伴感的理想伴侶型。',
    typicalBehaviorsZh: [
      '喜歡靠在飼主腳邊或沙發旁長時間休息',
      '對兒童或長輩互動溫和，較少激烈遊戲',
      '環境吵雜時會尋找安靜角落而非激烈反應',
    ],
    careTipsZh: [
      '維持穩定、低衝突的家庭氛圍，避免高壓訓練方式。',
      '定期溫和的身體照護與輕度散步即可滿足需求。',
    ],
    socialVoiceZh: '只要你需要，我的下巴隨時可以借你靠著。',
  },
  ESTP: {
    code: 'ESTP',
    tribe: 'SP',
    tribeLabelZh: PET_MBTI_TRIBE_LABEL_ZH.SP,
    titleZh: '極限運動狂熱者',
    behavioralTraitsZh: '爆發力強、破壞力也強，無聊時容易引發焦慮行為。',
    deepTraitsZh:
      '精力旺盛、行動導向，需要持續的身體與心智刺激。無聊或運動不足時，可能以啃咬、爆衝或過度興奮來釋放能量，是典型的高需求運動型性格。',
    typicalBehaviorsZh: [
      '一拿牽繩或球就興奮轉圈，戶外易爆衝追移動目標',
      '獨處無聊時可能啃家具或翻垃圾桶',
      '學會新把戲後立刻想重複表演換取獎勵',
    ],
    careTipsZh: [
      '每日安排充足跑步、拔河或嗅聞益智遊戲，優先於單純關籠。',
      '出門前執行「坐好等待」冷靜儀式，降低過度興奮。',
    ],
    socialVoiceZh: '沒有什麼是一顆球解決不了的，如果有，那就丟兩顆！',
  },
  ISTP: {
    code: 'ISTP',
    tribe: 'SP',
    tribeLabelZh: PET_MBTI_TRIBE_LABEL_ZH.SP,
    titleZh: '冷面獨行俠',
    behavioralTraitsZh: '獨立、自己玩自己的、對過度擁抱感到抗拒。',
    deepTraitsZh:
      '自主性高，重視個人空間與選擇權。可以與飼主親近，但討厭被強迫擁抱或過度打擾，擅長自己找樂子，是低黏膩、高獨立的類型。',
    typicalBehaviorsZh: [
      '能獨自玩益智玩具或啃骨頭數小時',
      '被突然抱起時可能掙扎或走開',
      '散步時對環境探索有主見，不總是跟隨節奏',
    ],
    careTipsZh: [
      '尊重「想被摸／不想被摸」的訊號，採邀請式互動。',
      '提供可預測的獨處角落，減少強迫身體接觸。',
    ],
    socialVoiceZh: '你可以摸我，但摸多久、什麼時候摸，由我決定。',
  },
  ESFP: {
    code: 'ESFP',
    tribe: 'SP',
    tribeLabelZh: PET_MBTI_TRIBE_LABEL_ZH.SP,
    titleZh: '陽光開心果',
    behavioralTraitsZh: '人來瘋、喜歡成為焦點，學會新技能就愛現。',
    deepTraitsZh:
      '表現欲強、情緒外顯，喜歡成為眾人焦點。學會新技能後會主動「表演」換取掌聲與零食，社交場合能量爆棚，需注意過度興奮的界線管理。',
    typicalBehaviorsZh: [
      '公園裡主動繞圈、翻滾或叼玩具引人注意',
      '拍照或眾人讚美時特別配合擺姿勢',
      '獨處太久會用吠叫或推挤把飼主拉回互動',
    ],
    careTipsZh: [
      '善用正向增強教導「冷靜」與「等待」，避免只獎勵興奮行為。',
      '安排固定表演與休息時段，防止過度刺激。',
    ],
    socialVoiceZh: '快看我！快看我！我剛發明的新把戲是不是酷斃了？',
  },
  ISFP: {
    code: 'ISFP',
    tribe: 'SP',
    tribeLabelZh: PET_MBTI_TRIBE_LABEL_ZH.SP,
    titleZh: '佛系發呆大師',
    behavioralTraitsZh: '隨遇而安、慵懶、幾乎沒有破壞性。',
    deepTraitsZh:
      '低能量、低衝突，隨遇而安。對環境要求不高，破壞性低，是適合靜態陪伴的類型，但需留意體重與關節，避免活動量過低。',
    typicalBehaviorsZh: [
      '一天中大量時間躺臥曬太陽或打盹',
      '散步速度慢，頻繁停下嗅聞但不急躁',
      '對突發噪音多半僅抬頭看一眼便繼續休息',
    ],
    careTipsZh: [
      '維持適度每日活動，避免完全靜態導致肥胖。',
      '以輕鬆嗅聞散步取代高強度運動即可。',
    ],
    socialVoiceZh: '能躺著就不要坐著，這是我對生活的最高致敬。',
  },
  ENTJ: {
    code: 'ENTJ',
    tribe: 'NT',
    tribeLabelZh: PET_MBTI_TRIBE_LABEL_ZH.NT,
    titleZh: '自信狗界領袖',
    behavioralTraitsZh: '喜歡當老大，在狗公園喜歡指揮或驅趕其他狗，自信滿滿。',
    deepTraitsZh:
      '自信、主導性強，在犬群中傾向掌控節奏與空間。需要清楚的界線與規則，否則可能對其他狗過度驅趕或資源掌控，適合有經驗的飼主引導。',
    typicalBehaviorsZh: [
      '狗公園會繞圈驅趕較膽小的狗，或佔據中央位置',
      '對資源（球、水碗）有優先取用傾向',
      '指令學得快，但會評估「是否值得聽」',
    ],
    careTipsZh: [
      '教導禮貌社交與召回，避免霸凌其他犬隻。',
      '以結構化領導與高價值獎勵建立合作關係。',
    ],
    socialVoiceZh: '跟著我走就對了，這片公園的規矩我說了算。',
  },
  INTJ: {
    code: 'INTJ',
    tribe: 'NT',
    tribeLabelZh: PET_MBTI_TRIBE_LABEL_ZH.NT,
    titleZh: '高智商戰略家',
    behavioralTraitsZh: '聰明但獨立，會自己找樂子，不輕易服從「無意義」的指令。',
    deepTraitsZh:
      '智商高、自主判斷強，會評估指令的合理性與報酬。能獨立解決問題（如開門、找藏食），訓練需有意義的挑戰，否則易「選擇性失聰」。',
    typicalBehaviorsZh: [
      '沒零食時對重複指令興趣缺缺',
      '會自行研究如何開櫃門或拿到高處食物',
      '獨處時能長時間專注益智玩具',
    ],
    careTipsZh: [
      '採高變化、有挑戰的訓練遊戲維持動機。',
      '管理環境，避免牠學會「不當捷徑」取食。',
    ],
    socialVoiceZh: '我知道你想讓我坐下，但我得先評估你有沒有拿零食。',
  },
  ENTP: {
    code: 'ENTP',
    tribe: 'NT',
    tribeLabelZh: PET_MBTI_TRIBE_LABEL_ZH.NT,
    titleZh: '調皮搗蛋發明家',
    behavioralTraitsZh: '學習力極強，會自己開門、開抽屜，總在尋找系統破綻。',
    deepTraitsZh:
      '好奇心與破解欲極強，把環境當成謎題。學習速度快，常測試規則邊界，需要豐富的心智刺激與監督，否則容易發明「新麻煩」。',
    typicalBehaviorsZh: [
      '反覆嘗試打開嬰兒柵欄、垃圾桶或冰箱',
      '學會新把戲後會變體「加料」逗飼主',
      '無聊時拆玩具、撕紙或 rearrange 家具區',
    ],
    careTipsZh: [
      '提供合法破壞與嗅聞管道，如紙箱尋寶、益智餵食器。',
      '規則一致且邊界清楚，獎勵「正確破解」而非亂開門。',
    ],
    socialVoiceZh: '規矩是用來打破的，比如那個說不能進去的廚房門。',
  },
  INTP: {
    code: 'INTP',
    tribe: 'NT',
    tribeLabelZh: PET_MBTI_TRIBE_LABEL_ZH.NT,
    titleZh: '哲學思考家',
    behavioralTraitsZh: '常常發呆看窗外，對特定事物有異常的執著，行為難以預測。',
    deepTraitsZh:
      '內心世界豐富，常陷入觀察與思考狀態。對特定刺激（如窗外鳥、某種聲音）可能異常執著，行為節奏難以預測，需要耐心與觀察才能理解牠的邏輯。',
    typicalBehaviorsZh: [
      '長時間盯著窗外鳥或路過行人',
      '對某個玩具或角落反覆嗅聞、刨挖',
      '情緒起伏較難從外表判斷，偶發性行為多',
    ],
    careTipsZh: [
      '記錄觸發模式，用環境管理減少過度執著。',
      '尊重牠的觀察時間，避免強行打斷。',
    ],
    socialVoiceZh: '我不是在發呆，我是在精算外面那隻鳥的飛行軌跡。',
  },
  ENFJ: {
    code: 'ENFJ',
    tribe: 'NF',
    tribeLabelZh: PET_MBTI_TRIBE_LABEL_ZH.NF,
    titleZh: '暖心治癒犬',
    behavioralTraitsZh: '敏銳察覺主人與家庭成員的情緒，高共情，喜歡肢體接觸。',
    deepTraitsZh:
      '共情力高，能敏銳讀取家庭成員情緒並主動靠近安慰。肢體接觸需求強，是情感支持型伴侶，但過度吸收他人壓力時也需自己的休息空間。',
    typicalBehaviorsZh: [
      '飼主哭泣或聲音低落時主動蹭臉、舔手',
      '家庭爭吵時可能焦慮踱步或試圖介入',
      '喜歡全家聚在一起時窩在中間',
    ],
    careTipsZh: [
      '保持情緒穩定的互動，避免對牠發洩負面情緒。',
      '每日保留安靜獨處時段，避免情感過載。',
    ],
    socialVoiceZh:
      '我感覺到你今天有點累，沒關係，我準備了一個大大的擁抱給你。',
  },
  INFJ: {
    code: 'INFJ',
    tribe: 'NF',
    tribeLabelZh: PET_MBTI_TRIBE_LABEL_ZH.NF,
    titleZh: '敏感守護精靈',
    behavioralTraitsZh: '分離焦慮偏高，極度依賴單一主人，對環境變動敏感。',
    deepTraitsZh:
      '情感依附深、對環境與人際變化高度敏感。容易形成對單一飼主的強烈依賴，分離時焦慮明顯，需要漸進式獨立訓練與可預測的作息。',
    typicalBehaviorsZh: [
      '飼主拿鑰匙或穿鞋就開始焦慮跟隨',
      '搬家或家具變動後食慾或睡眠受影響',
      '對陌生人友善度取決於飼主態度',
    ],
    careTipsZh: [
      '建立離家儀式與短時分離練習，搭配嗅聞墊。',
      '避免突然長時間獨處，惡化時請諮詢行為獸醫。',
    ],
    socialVoiceZh: '你出門的每一秒鐘，我都在門口計算著你回來的時間。',
  },
  ENFP: {
    code: 'ENFP',
    tribe: 'NF',
    tribeLabelZh: PET_MBTI_TRIBE_LABEL_ZH.NF,
    titleZh: '自由靈魂探險家',
    behavioralTraitsZh: '好奇心極重，散步時什麼都要聞，容易分心。',
    deepTraitsZh:
      '好奇心驅動、探索欲強，世界充滿值得嗅聞的新奇。容易在散步或訓練中分心，需要結構化引導將探索欲轉為正向嗅聞任務。',
    typicalBehaviorsZh: [
      '散步每幾步就停下嗅聞，難以直線前進',
      '新玩具或新環境會興奮調查數十分鐘',
      '召回時常被更有趣的氣味「劫持」',
    ],
    careTipsZh: [
      '安排「嗅聞優先」散步滿足探索需求，再練紀律。',
      '用變化豐富的益智遊戲消耗心智能量。',
    ],
    socialVoiceZh: '哇！那個草叢裡一定藏著宇宙的秘密，我得去聞聞！',
  },
  INFP: {
    code: 'INFP',
    tribe: 'NF',
    tribeLabelZh: PET_MBTI_TRIBE_LABEL_ZH.NF,
    titleZh: '溫吞害羞寶寶',
    behavioralTraitsZh: '膽小、謹慎，對巨大聲響恐懼，需要主人大量鼓勵。',
    deepTraitsZh:
      '謹慎內向、對威脅敏感，需要大量正向經驗累積信心。巨大聲響、快速動作或強迫社交易觸發恐懼，適合低壓、漸進式的脫敏與鼓勵。',
    typicalBehaviorsZh: [
      '打雷或鞭炮時躲床底、發抖',
      '新環境先躲飼主身後，熟悉後才探索',
      '被大聲喝斥後可能長時間退縮',
    ],
    careTipsZh: [
      '採漸進式脫敏，絕不強迫面對恐懼源。',
      '以零食與溫柔語調建立「世界安全」的連結。',
    ],
    socialVoiceZh: '外面的世界有點可怕，但在你身後我就什麼都不怕了。',
  },
};

export function getPetMbtiProfile(
  code: string | null | undefined,
): PetMbtiProfileEntry | null {
  if (!code) return null;
  return PET_MBTI_MATRIX[code as PetMbtiTypeCode] ?? null;
}

export function isPetMbtiTypeCode(code: string): code is PetMbtiTypeCode {
  return code in PET_MBTI_MATRIX;
}
