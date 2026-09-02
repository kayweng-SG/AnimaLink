# AnimaLink 產品架構心智圖

> 本文件為 AnimaLink 產品模組全景圖，與 `.cursorrules` 開發規範互為參照。  
> 更新時請同步維護兩份文件的一致性。

## 產品模組心智圖 (Mermaid)

```mermaid
mindmap
  root((AnimaLink<br/>科學行為分析 × AI 代理))
    MarTech 一方數據飛輪
      遊戲化打卡獲客
      PET-MBTI 測驗拉新
      高黏著歷史行為 1st-Party Data
      漏斗與 Aha Moment 追蹤
    模組 0 Today's Dashboard
      生理即時指標分數
      情緒即時指標分數
      智能異常預警捷徑
      Supabase Realtime 推送
      骨架屏優雅降級
    模組 1 帳號與寵物檔案
      Supabase Auth 登入
      寵物檔案 pet_profile
      PET-MBTI 數位化測驗
      C-BARQ / MCPQ-R 題庫
      Co-parenting 協同照顧者
      pet_user_binding 多飼主
      獸醫院端 API 預留接口
    模組 2 每日行為紀錄
      遊戲化每日打卡
      連續 7 天解鎖進階指南
      Data Override 人工確認覆寫
      human_verified 優先權
      IoT 自動收集對帳
      每日正向增強遊戲推薦
    模組 3 數據儀表板
      時間序列行為趨勢
      外部事件交叉比對
      行為異常熱力圖
      動態 Baseline 個人曲線
    模組 4 全局社群對比
      Global Benchmarking 常模
      品種年齡分層對比
      安撫引導敘述
      避免排名焦慮設計
    模組 5 AI 智能功能
      雙軌 RAG Pet-to-Human 對話
      一方數據上下文記憶
      AKC PetMD 英文語料
      PetTalk 中文語料
      按讚按踩修正回饋
      獸醫專業免責聲明
      自適應動態預警
      年齡品種動態閾值
      知識庫緊急處置指引
      多模態短影音姿態辨識
      AI 行為健康週報月報
      SSE 串流報告
    模組 6 專家與設定
      PDF 臨床報告導出
      CSV 數據導出
      情境時間軸標註
      細粒度隱私勾選
      48 小時限時分享連結
      share_token 過期失效
    技術底座
      Supabase PostgreSQL
      Row Level Security
      pgvector 向量檢索
      Edge Functions
      環境變數憑證管理
    開發管線
      Step1 傳統計分即時 UI
      Step2 輕量模型結構化
      Step3 旗艦模型 SSE 串流
      Prompt Caching 降本
      統一 logger 錯誤處理
```

## 模組依賴與數據流

```mermaid
flowchart TB
    subgraph Acquisition["獲客層 MarTech"]
        A1[遊戲化打卡]
        A2[PET-MBTI 測驗]
        A3[社群分享]
    end

    subgraph M1["模組 1 帳號與寵物檔案"]
        B1[user_profile]
        B2[pet_profile]
        B3[assessment_record]
        B4[Co-parenting binding]
        B5[獸醫院 API 接口]
    end

    subgraph M2["模組 2 每日行為紀錄"]
        C1[手動打卡]
        C2[IoT 感測]
        C3[Data Override<br/>human_verified]
        C4[7 天里程碑獎勵]
    end

    subgraph M0["模組 0 Today's Dashboard"]
        D1[生理情緒即時分數]
        D2[異常預警捷徑]
    end

    subgraph M35["模組 3 & 4 儀表板與常模"]
        E1[時間序列趨勢]
        E2[事件異常熱力圖]
        E3[Global Benchmarking]
    end

    subgraph M5["模組 5 AI 智能"]
        F1[動態 Baseline 預警]
        F2[雙軌 RAG 對話]
        F3[多模態姿態辨識]
        F4[週報月報 SSE]
    end

    subgraph M6["模組 6 專家與設定"]
        G1[PDF CSV 導出]
        G2[細粒度限時分享 48h]
    end

    subgraph DataAsset["一方數據資產 1st-Party"]
        H1[(歷史行為庫)]
        H2[(異常與預警紀錄)]
        H3[(RAG 回饋)]
    end

    A1 --> C1
    A2 --> B3
    A3 --> G2

    B1 --> B2
    B2 --> B3
    B2 --> B4
    B5 -.-> B2

    C1 --> C3
    C2 --> C3
    C3 --> H1
    C4 --> F2

    B3 --> F1
    H1 --> F1
    F1 --> D2
    F1 --> D1

    H1 --> E1
    H2 --> E2
    E3 --> E1

    H1 --> F2
    H2 --> F2
    B3 --> F2
    F2 --> H3

    H1 --> F4
    F3 --> H1

    E1 --> G1
    G1 --> G2

    D2 --> F2
```

## 模組速查表

| 模組 | 名稱 | 核心職責 |
|------|------|----------|
| 0 | Today's Dashboard | 生理／情緒即時指標、智能異常預警捷徑、Realtime 推送 |
| 1 | 帳號與寵物檔案 | Auth、PET-MBTI、C-BARQ/MCPQ-R、Co-parenting、獸醫院 API 預留 |
| 2 | 每日行為紀錄 | 打卡、7 天解鎖、Data Override、正向增強遊戲 |
| 3 | 數據儀表板 | 時間序列、外部事件交叉比對、異常熱力圖 |
| 4 | 全局社群對比 | Global Benchmarking、常模對比、安撫引導 |
| 5 | AI 智能功能 | 雙軌 RAG、動態預警、多模態辨識、週報月報 |
| 6 | 專家與設定 | PDF/CSV 導出、細粒度隱私、48h 限時分享 |

## 關鍵業務規則速記

- **Data Override：** 手動 `human_verified` > IoT / AI 推斷；保留審計欄位。
- **動態預警：** 依年齡／品種調整閾值（例：高齡犬活動量 -15%、幼犬 -35%）；推播含就醫指引。
- **雙軌 RAG：** 一方數據 + 外部語料（EN: AKC/PetMD；ZH: PetTalk）；內嵌獸醫免責。
- **限時分享：** 用戶勾選寵物／時間區間／隱私範圍；連結 48 小時自動失效。
- **基準測試寵物：** 開發與測試預設使用名為 **Mega** 的標準犬隻模型。
