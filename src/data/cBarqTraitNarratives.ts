import type { CBarqDimensionKey } from '@/data/cBarqDimensions';
import type { CBarqSeverityBand } from '@/lib/mapCBarqToRadar';

export type CBarqTraitNarrative = {
  /** 此面向的核心特質（學術語意） */
  traitZh: string;
  /** 依分數帶描述日常可觀察行為 */
  behaviors: Record<CBarqSeverityBand, string>;
};

/**
 * C-BARQ 14 子量表特質與行為敘述（規則引擎用，僅描述寵物）。
 */
export const C_BARQ_TRAIT_NARRATIVES: Record<
  CBarqDimensionKey,
  CBarqTraitNarrative
> = {
  stranger_directed_aggression: {
    traitZh:
      '反映對「非家庭成員」接近時的警戒與防衛傾向，與社交信心及領地意識密切相關。',
    behaviors: {
      low: '訪客進門時多數時間保持友善或觀望，較少低吼、齜牙或衝向門口。',
      moderate: '對特定情境（如門鈴、快遞）會吠叫警戒，但在飼主安撫後能冷靜下來。',
      elevated:
        '陌生人靠近家門或伸手時易出現持續吠叫、衝撞、齜牙等防衛行為，需結構化脫敏。',
    },
  },
  owner_directed_aggression: {
    traitZh:
      '衡量在資源競爭、身體限制或負向互動時，對飼主表現敵意的傾向。',
    behaviors: {
      low: '被移開、梳毛或打斷玩耍時，多以退讓或轉移注意力回應，很少對飼主齜牙。',
      moderate: '偶爾在護食或疲勞時表現不耐，但通常可被零食與短暫休息緩解。',
      elevated:
        '被觸碰特定部位、沒收物品或責罵時，可能低吼、咬空或真咬，需專業行為介入。',
    },
  },
  dog_directed_aggression: {
    traitZh: '面對陌生犬隻時的攻擊或威嚇反應，影響散步與狗公園社交品質。',
    behaviors: {
      low: '路上遇犬多能平行散步或禮貌嗅聞，很少拉緊牽繩衝撞。',
      moderate: '對體型或氣場較強的犬會先觀察，偶爾吠叫但可透過距離管理改善。',
      elevated:
        '陌生犬接近時常固定盯視、身體僵硬並吠叫／衝撞，建議 muzzle 訓練與行為師評估。',
    },
  },
  dog_rivalry: {
    traitZh:
      '多犬家庭中對食物、玩具、飼主關注或休息空間的競爭與敵意（單犬飼養供氣質參考）。',
    behaviors: {
      low: '與同住犬能共享空間與資源，很少為玩具或位置爭執。',
      moderate: '偶爾搶玩具或擠位，但多數衝突可在飼主介入後迅速平息。',
      elevated:
        '餵食或飼主撫摸另一隻狗時易爆發衝突，需分開餵食與建立資源儀式。',
    },
  },
  stranger_directed_fear: {
    traitZh: '對陌生人的恐懼與退避，與早期社交化及遺傳氣質有關。',
    behaviors: {
      low: '新訪客進門後能主動嗅聞或討摸，身體語言放鬆、尾巴自然擺動。',
      moderate: '初見會退後或躲在飼主身後，熟悉後才願意接近，需給予選擇權。',
      elevated:
        '陌生人一靠近就夾尾、發抖或試圖逃離，強迫接觸可能惡化恐懼。',
    },
  },
  nonsocial_fear: {
    traitZh:
      '對非社交刺激（噪音、交通、吸塵器、獸醫環境）的恐懼與泛化焦慮。',
    behaviors: {
      low: '打雷、鞭炮或吸塵器啟動時多半好奇觀望，很快恢復平靜。',
      moderate: '特定聲響會緊張或尋找飼主，但安撫與零食可幫助穩定。',
      elevated:
        '雷雨、施工或就醫時可能發抖、躲藏、拒食，建議建立安全窩點與脫敏計畫。',
    },
  },
  dog_fear: {
    traitZh: '面對陌生犬隻時的恐懼、凍結或逃離反應。',
    behaviors: {
      low: '狗公園或散步遇犬時身體放鬆，願意嗅聞或短暫玩耍。',
      moderate: '對某些體型或高能量犬會先觀察，需要飼主放慢步伐與增加距離。',
      elevated:
        '遠遠看到陌生犬就夾尾、拉牽繩想逃或凍結不動，需漸進式犬社交訓練。',
    },
  },
  separation_related_problems: {
    traitZh:
      '與飼主分離時的情緒調節能力，包含吠叫、破壞、排泄異常等。',
    behaviors: {
      low: '獨處數小時仍能休息或玩玩具，回家時興奮但不失控。',
      moderate: '短暫離家偶爾吠叫，多數在 15 分鐘內平靜，可搭配嗅聞墊。',
      elevated:
        '飼主一離開就持續吠叫、抓門、破壞或隨地排泄，需系統化分離訓練。',
    },
  },
  attachment_attention_seeking: {
    traitZh:
      '對飼主身體接近與互動的依戀強度，包含尾隨、推挤、持續討摸。',
    behaviors: {
      low: '能獨立休息或玩耍，飼主忙碌時不會持續打擾。',
      moderate: '偶爾跟著走動或用鼻子頂手討摸，但能接受「等一下」指令。',
      elevated:
        '幾乎寸步不離、推挤或吠叫求關注，獨立遊戲時間難以建立。',
    },
  },
  trainability: {
    traitZh:
      '學習指令、抗干擾與配合日常管理的意願與能力（含反向計分題）。',
    behaviors: {
      low: '新指令需反覆練習，戶外易分心，較難在干擾下穩定服從。',
      moderate: '家中指令穩定，戶外需更高價值零食與短次數訓練。',
      elevated:
        '能快速學會新把戲並在干擾環境維持專注，適合進階嗅聞或競技訓練。',
    },
  },
  chasing: {
    traitZh: '追逐移動獵物（貓、鳥、松鼠、腳踏車）的本能衝動強度。',
    behaviors: {
      low: '散步見松鼠或貓多半僅注視，很少爆衝追獵。',
      moderate: '偶爾爆衝但可被召回，需牽繩與替代嗅聞遊戲。',
      elevated:
        '一見移動目標就全力衝刺，戶外必須牽繩管理並提供釋放本能的管道。',
    },
  },
  excitability: {
    traitZh:
      '對日常事件（門鈴、回家、出門、玩耍邀請）的情緒喚起與興奮程度。',
    behaviors: {
      low: '門鈴響或飼主回家時反應溫和，能較快冷靜坐下。',
      moderate: '會興奮搖尾或跳躍，但 1–2 分鐘內可穩定。',
      elevated:
        '一聽鑰匙聲或拿牽繩就狂跳、轉圈、咬牽繩，需出門前冷靜儀式。',
    },
  },
  touch_sensitivity: {
    traitZh:
      '身體照護與獸醫觸診時的觸覺耐受度，含剪甲、洗澡、梳毛。',
    behaviors: {
      low: '梳毛、剪甲、擦腳多能配合，獸醫觸診時身體較放鬆。',
      moderate: '某些部位（如腳掌）會閃躲，但零食配對可改善。',
      elevated:
        '一被碰特定部位就掙扎、低吼或咬，照護與就醫需低壓脫敏。',
    },
  },
  energy_level: {
    traitZh:
      '整體活動需求、玩耍頻率與「幼犬感」精力表現，影響運動量規劃。',
    behaviors: {
      low: '偏好長時間躺臥，短散步即可滿足，高齡需留意關節負荷。',
      moderate: '每日固定散步加 20–30 分鐘互動遊戲即可平衡。',
      elevated:
        '長時間運動後仍精力充沛，需心智刺激（嗅聞、益智玩具）避免無聊破壞。',
    },
  },
};
