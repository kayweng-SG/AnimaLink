BEGIN;

-- ==========================================
-- 模組 A：全站靜態常模與知識庫 (常規與標準)
-- ==========================================

-- 1. 犬種字典表
CREATE TABLE breed_dictionary (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name_zh VARCHAR(50) NOT NULL,                           -- 中文名稱 (例：西施犬)
    name_en VARCHAR(50) NOT NULL,                           -- 英文名稱 (例：Shih Tzu)
    size_category VARCHAR(20) NOT NULL,                     -- 體型分類: SMALL, MEDIUM, LARGE, GIANT
    
    -- 品種天性標準 (同品種平均值 1-10 分)
    trait_sociability INT CHECK (trait_sociability BETWEEN 1 AND 10),  -- 親人度
    trait_trainability INT CHECK (trait_trainability BETWEEN 1 AND 10),-- 服從性
    trait_energy INT CHECK (trait_energy BETWEEN 1 AND 10),            -- 活動量
    trait_anxiety INT CHECK (trait_anxiety BETWEEN 1 AND 10),          -- 焦慮度
    trait_alertness INT CHECK (trait_alertness BETWEEN 1 AND 10),      -- 警惕性
    
    -- 生理與壽命標準
    weight_min DECIMAL(5,2),                                -- 標準體重下限 (kg)
    weight_max DECIMAL(5,2),                                -- 標準體重上限 (kg)
    lifespan_min INT,                                       -- 平均壽命下限 (年)
    lifespan_max INT,                                       -- 平均壽命上限 (年)
    
    behavioral_summary TEXT,                                -- 深度行為綜述
    
    -- 系統欄位
    create_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    delete_date TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

-- 2. 健康問題百科
CREATE TABLE health_issue_encyclopedia (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    disease_name VARCHAR(100) NOT NULL,                    -- 疾病名稱
    body_system VARCHAR(50),                                -- 影響系統 (例：BONE, SKIN, DIGESTIVE)
    severity_level VARCHAR(20),                             -- 嚴重程度 (例：LOW, MEDIUM, HIGH)
    onset_age_stage VARCHAR(20),                            -- 好發年齡層 (例：PUPPY, ADULT, SENIOR)
    symptoms_desc TEXT,                                     -- 症狀描述
    daily_care_tips TEXT,                                   -- 日常照護建議
    medical_advice TEXT,                                    -- 專業醫療建議
    
    -- 系統欄位
    create_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    delete_date TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

-- 3. 犬種與健康風險關聯表 (多對多)
CREATE TABLE breed_health_risk_mapping (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    breed_id UUID REFERENCES breed_dictionary(id) ON DELETE CASCADE,
    issue_id UUID REFERENCES health_issue_encyclopedia(id) ON DELETE CASCADE,
    risk_prevalence VARCHAR(20),                            -- 風險機率 (例：HIGH_RISK, MODERATE_RISK)
    
    -- 系統欄位
    create_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    delete_date TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

-- ==========================================
-- 模組 B：動態用戶與寵物主檔
-- ==========================================

-- 4. 用戶主檔（id 對齊 Supabase Auth）
CREATE TABLE user_profile (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email VARCHAR(255) UNIQUE NOT NULL,                     -- 電子郵件
    auth_provider VARCHAR(20) NOT NULL DEFAULT 'EMAIL',     -- 驗證提供者: EMAIL, GOOGLE, APPLE, LINE
    line_user_id VARCHAR(255),                              -- LINE 專屬識別碼
    
    -- 系統欄位
    create_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    delete_date TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

-- 5. 寵物主檔
CREATE TABLE pet_profile (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES user_profile(id) ON DELETE CASCADE,
    primary_breed_ids UUID[],                               -- 支援多重血統的品種 ID 陣列 (米克斯設計)
    name VARCHAR(50) NOT NULL,                              -- 寵物名字
    birth_date DATE,                                        -- 出生日期
    current_weight DECIMAL(5,2),                            -- 目前體重 (kg)
    gender VARCHAR(10),                                     -- 性別: MALE, FEMALE
    is_neutered BOOLEAN DEFAULT FALSE,                      -- 是否絕育
    breed_name_zh VARCHAR(50),                              -- 品種中文名（Phase 1 手選）
    
    -- 系統欄位
    create_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    delete_date TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

-- ==========================================
-- 模組 C：行為評估與打卡紀錄
-- ==========================================

-- 6. 行為評估紀錄 (測驗結果結算)
CREATE TABLE assessment_record (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id UUID NOT NULL REFERENCES pet_profile(id) ON DELETE CASCADE,
    test_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    framework VARCHAR(20) DEFAULT 'C-BARQ',
    
    -- C-BARQ 維度分數 (1-10)
    strangeraggr INT CHECK (strangeraggr IS NULL OR strangeraggr BETWEEN 1 AND 10),
    owneraggr INT CHECK (owneraggr IS NULL OR owneraggr BETWEEN 1 AND 10),
    dogaggr INT CHECK (dogaggr IS NULL OR dogaggr BETWEEN 1 AND 10),
    dogfear INT CHECK (dogfear IS NULL OR dogfear BETWEEN 1 AND 10),
    sepprobs INT CHECK (sepprobs IS NULL OR sepprobs BETWEEN 1 AND 10),
    excitability INT CHECK (excitability IS NULL OR excitability BETWEEN 1 AND 10),
    attachatten INT CHECK (attachatten IS NULL OR attachatten BETWEEN 1 AND 10),
    assessment_result JSONB,
    
    -- PRD 五軸雷達分數 (Phase 2 映射，可為 NULL)
    score_sociability INT CHECK (score_sociability IS NULL OR score_sociability BETWEEN 1 AND 10),
    score_trainability INT CHECK (score_trainability IS NULL OR score_trainability BETWEEN 1 AND 10),
    score_energy INT CHECK (score_energy IS NULL OR score_energy BETWEEN 1 AND 10),
    score_alertness INT CHECK (score_alertness IS NULL OR score_alertness BETWEEN 1 AND 10),
    score_anxiety INT CHECK (score_anxiety IS NULL OR score_anxiety BETWEEN 1 AND 10),
    
    -- 系統欄位
    create_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    delete_date TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

-- 7. 每日行為打卡紀錄 (單表多型設計)
CREATE TABLE daily_behavior_record (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id UUID REFERENCES pet_profile(id) ON DELETE CASCADE,
    record_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    category VARCHAR(20) NOT NULL,                          -- 紀錄分類: ROUTINE, EMOTION, PHYSIO
    sub_category VARCHAR(50) NOT NULL,                      -- 子分類: WALK, POOP, PLAY, MOOD, etc.
    
    value_numeric DECIMAL(8,2),                             -- 數值型數據 (如：散步分鐘數、便便份量值)
    value_rating INT,                                       -- 評分型數據 (如：便便形狀布里斯托 1-5 分)
    
    visual_tag VARCHAR(50),                                 -- 外觀標籤 (如：便便顏色)
    emotion_tag VARCHAR(50),                                -- 情緒或誘因標籤
    memo TEXT,                                              -- 自由備忘錄
    data_source VARCHAR(20) DEFAULT 'MANUAL',               -- MANUAL | IOT
    status VARCHAR(20) DEFAULT 'active',                    -- UGC 審核預留
    
    -- 系統欄位
    create_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    delete_date TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

-- ==========================================
-- 模組 D：系統通知與自動化觸發
-- ==========================================

-- 8. 系統全局觸發規則表
CREATE TABLE system_trigger_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_name VARCHAR(100) NOT NULL,                        -- 規則名稱 (例：季測驗提醒)
    trigger_type VARCHAR(50) NOT NULL,                      -- 觸發類型: TIME_BASED, EVENT_BASED
    interval_days INT,                                      -- 間隔天數
    notification_title VARCHAR(255),                        -- 預設標題
    notification_body TEXT,                                 -- 預設內容
    is_active BOOLEAN DEFAULT TRUE,
    
    -- 系統欄位
    create_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    delete_date TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

-- 9. 用戶通知偏好設定表
CREATE TABLE user_notification_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES user_profile(id) ON DELETE CASCADE,
    
    -- 通知類型開關
    allow_assessment_reminders BOOLEAN DEFAULT TRUE,
    allow_health_alerts BOOLEAN DEFAULT TRUE,
    
    -- 通路渠道開關
    enable_in_app BOOLEAN DEFAULT TRUE,
    enable_email BOOLEAN DEFAULT TRUE,
    enable_line BOOLEAN DEFAULT FALSE,
    
    -- 系統欄位
    create_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    delete_date TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

-- 10. 系統通知派發紀錄表 (全通路追蹤)
CREATE TABLE notification_dispatch_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES user_profile(id) ON DELETE CASCADE,
    rule_id UUID REFERENCES system_trigger_rules(id),
    
    channel VARCHAR(20) NOT NULL,                           -- 渠道: IN_APP, EMAIL, LINE
    title VARCHAR(255),
    content TEXT,
    status VARCHAR(20) DEFAULT 'PENDING',                   -- 狀態: PENDING, SENT, FAILED, READ
    
    -- 系統欄位
    create_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    delete_date TIMESTAMP WITH TIME ZONE DEFAULT NULL
);

COMMIT;