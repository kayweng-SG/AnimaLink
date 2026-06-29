import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PersonalityRadarChart from '@/components/charts/PersonalityRadarChart';
import StreamingReport from '@/components/StreamingReport';
import { mapCBarqToRadarDimensions } from '@/lib/mapCBarqToRadar';
import {
  C_BARQ_QUESTIONS,
  C_BARQ_SCORING_QUESTIONS,
  type CBarqOption,
} from '@/data/cBarqQuestions';
import { useAuth } from '@/hooks/useAuth';
import {
  applyAnswerToAccumulator,
  createEmptyAccumulator,
  finalizeCBarqScores,
  type CBarqAssessmentResultPayload,
  type DimensionAccumulator,
} from '@/lib/cBarqScoring';
import { fetchMegaPet, getErrorMessage, MEGA_PET_NAME } from '@/lib/fetchMegaPet';
import { saveAssessmentScores } from '@/lib/saveAssessmentScores';
import { startPetMbtiAssessment } from '@/lib/startPetMbtiAssessment';
import { getSupabaseClient } from '@/lib/supabaseClient';
import { verifySupabaseClient } from '@/lib/verifySupabaseClient';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import type { PetRow } from '@/types/database';

export type MegaDisplay = {
  name: string;
  breed: string;
};

type AssessmentStage = 'welcome' | 'questionnaire' | 'report';

type AssessmentUIProps = {
  /** 返回 App 首頁（路由模式） */
  onExitHome?: () => void;
};

type ChatMessage = {
  sender: 'ai' | 'user';
  text: string;
  options?: CBarqOption[] | null;
};

const DEFAULT_MEGA: MegaDisplay = {
  name: MEGA_PET_NAME,
  breed: '黃金獵犬',
};

const TOTAL_STEPS = C_BARQ_QUESTIONS.length;
const SCORING_TOTAL = C_BARQ_SCORING_QUESTIONS.length;

export default function AssessmentUI({ onExitHome }: AssessmentUIProps) {
  const supabase = useMemo(() => getSupabaseClient(), []);
  const { user } = useAuth();

  const [stage, setStage] = useState<AssessmentStage>('welcome');
  const [mega, setMega] = useState<MegaDisplay>(DEFAULT_MEGA);
  const [petRow, setPetRow] = useState<PetRow | null>(null);
  const [assessmentId, setAssessmentId] = useState<string | null>(null);
  const [loadStatus, setLoadStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [loadError, setLoadError] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [dimensionAccumulator, setDimensionAccumulator] =
    useState<DimensionAccumulator>(createEmptyAccumulator);
  const [finalScores, setFinalScores] =
    useState<CBarqAssessmentResultPayload | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  const loadMega = useCallback(async () => {
    setLoadStatus('loading');
    setLoadError(null);

    const clientStatus = await verifySupabaseClient(supabase);
    if (clientStatus.state === 'error') {
      setLoadStatus('error');
      setLoadError(clientStatus.message);
      return;
    }

    if (!supabase) {
      setMega(DEFAULT_MEGA);
      setLoadStatus('ready');
      return;
    }

    try {
      const ownerId = user?.id ?? null;
      const pet = await fetchMegaPet(supabase, ownerId);
      setPetRow(pet);
      setMega({ name: pet.name, breed: DEFAULT_MEGA.breed });
      setLoadStatus('ready');
    } catch (error) {
      setMega(DEFAULT_MEGA);
      setLoadStatus('ready');
      setLoadError(getErrorMessage(error));
    }
  }, [supabase, user?.id]);

  useEffect(() => {
    loadMega();
  }, [loadMega]);

  useEffect(() => {
    if (stage !== 'questionnaire') return;
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, stage]);

  useEffect(() => {
    if (stage !== 'questionnaire') return;

    if (currentStep < TOTAL_STEPS) {
      setIsTyping(true);
      const timer = window.setTimeout(() => {
        setIsTyping(false);
        const q = C_BARQ_QUESTIONS[currentStep];
        setMessages((prev) => [
          ...prev,
          { sender: 'ai', text: q.text, options: q.options },
        ]);
      }, 900);
      return () => window.clearTimeout(timer);
    }
  }, [currentStep, stage]);

  const completeAssessment = useCallback(
    async (accumulator: DimensionAccumulator) => {
      setIsSaving(true);
      setSaveError(null);

      const scores = finalizeCBarqScores(accumulator);
      setFinalScores(scores);

      try {
        if (assessmentId && supabase) {
          await saveAssessmentScores(assessmentId, scores, supabase);
          trackEvent(AnalyticsEvents.ASSESSMENT_SCORES_SAVED, {
            assessment_id: assessmentId,
            pet_name: mega.name,
          });
        }
      } catch (error) {
        setSaveError(getErrorMessage(error));
      } finally {
        setIsSaving(false);
      }

      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: `太棒了！${mega.name} 的 C-BARQ 評估已完成 🎉`,
          options: null,
        },
      ]);
      trackEvent(AnalyticsEvents.ASSESSMENT_COMPLETED, { pet_name: mega.name });
      setStage('report');
    },
    [assessmentId, supabase, mega.name],
  );

  const [startError, setStartError] = useState<string | null>(null);

  const handleStartAssessment = async () => {
    setStartError(null);
    setDimensionAccumulator(createEmptyAccumulator());
    setFinalScores(null);
    setSaveError(null);
    setMessages([]);
    setCurrentStep(0);

    if (!user) {
      setStartError('請先登入後再開始測驗，以符合 RLS 資料安全政策。');
      return;
    }

    if (!petRow || !supabase) {
      setStartError('無法載入寵物資料，請稍後再試。');
      return;
    }

    try {
      const { assessmentId: newId } = await startPetMbtiAssessment(
        petRow,
        supabase,
      );
      setAssessmentId(newId);
      setStage('questionnaire');
    } catch (error) {
      setAssessmentId(null);
      setStartError(getErrorMessage(error));
    }
  };

  const handleExitHome = () => {
    if (onExitHome) {
      onExitHome();
      return;
    }
    handleRestart();
  };

  const handleOptionClick = (option: CBarqOption) => {
    const question = C_BARQ_QUESTIONS[currentStep];

    let nextAccumulator = dimensionAccumulator;
    if (question.dimension && !question.isIntro) {
      nextAccumulator = applyAnswerToAccumulator(
        dimensionAccumulator,
        question.dimension,
        option.value,
        question.weight,
      );
      setDimensionAccumulator(nextAccumulator);
    }

    setMessages((prev) => {
      const next = [...prev];
      if (next.length > 0) {
        next[next.length - 1] = { ...next[next.length - 1], options: null };
      }
      return [...next, { sender: 'user', text: option.label }];
    });

    const nextStep = currentStep + 1;
    setCurrentStep(nextStep);

    if (nextStep === TOTAL_STEPS) {
      void completeAssessment(nextAccumulator);
    }
  };

  const handleRestart = () => {
    setStage('welcome');
    setMessages([]);
    setCurrentStep(0);
    setDimensionAccumulator(createEmptyAccumulator());
    setFinalScores(null);
    setAssessmentId(null);
    setSaveError(null);
  };

  if (loadStatus === 'loading') {
    return <AssessmentSkeleton />;
  }

  if (stage === 'welcome') {
    return (
      <WelcomeStaticView
        mega={mega}
        loadError={loadError}
        startError={startError}
        onStart={handleStartAssessment}
        onRetry={loadMega}
        onExitHome={onExitHome ? handleExitHome : undefined}
      />
    );
  }

  if (stage === 'questionnaire') {
    return (
      <QuestionnaireView
        mega={mega}
        messages={messages}
        currentStep={currentStep}
        isTyping={isTyping}
        isSaving={isSaving}
        chatEndRef={chatEndRef}
        onOptionClick={handleOptionClick}
        onExit={handleExitHome}
      />
    );
  }

  return (
    <ReportView
      mega={mega}
      scores={finalScores}
      saveError={saveError}
      onRestart={handleExitHome}
    />
  );
}

type WelcomeStaticViewProps = {
  mega: MegaDisplay;
  loadError: string | null;
  startError?: string | null;
  onStart: () => void;
  onRetry: () => void;
  onExitHome?: () => void;
};

function WelcomeStaticView({
  mega,
  loadError,
  startError,
  onStart,
  onRetry,
  onExitHome,
}: WelcomeStaticViewProps) {
  return (
    <div className="flex h-full flex-1 flex-col overflow-hidden bg-gradient-to-br from-orange-50 via-amber-50/80 to-white">
      <div className="flex flex-1 flex-col overflow-y-auto px-6 pb-10 pt-12">
        <section className="animate-fade-in flex flex-1 flex-col text-center">
          <div className="relative mx-auto mb-6 flex h-24 w-24 items-center justify-center">
            <div
              className="absolute inset-0 rounded-[1.75rem] bg-gradient-to-tr from-orange-400 to-amber-300 opacity-40 blur-2xl"
              aria-hidden
            />
            <div className="relative flex h-24 w-24 rotate-3 items-center justify-center rounded-[1.75rem] bg-gradient-to-tr from-orange-500 to-amber-400 shadow-xl shadow-orange-200/60">
              <span className="text-5xl" aria-hidden>
                🐾
              </span>
            </div>
          </div>

          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-orange-500">
            PET-MBTI · C-BARQ
          </p>
          <h1 className="text-[1.65rem] font-black leading-snug tracking-tight text-gray-900">
            AnimaLink: 解碼寵物心靈
          </h1>
          <p className="mx-auto mt-4 max-w-[17rem] text-sm leading-relaxed text-gray-600">
            透過科學量表，理解{' '}
            <span className="font-bold text-orange-600">{mega.name}</span>
            {' '}的行為密碼
          </p>

          <div className="mx-auto mt-8 w-full max-w-xs rounded-2xl border border-orange-100/90 bg-white/80 p-4 text-left shadow-sm backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-100 to-amber-50 text-2xl">
                🐕
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-gray-400">目前測驗對象</p>
                <p className="truncate text-base font-bold text-gray-900">
                  {mega.name}
                </p>
                <p className="truncate text-xs text-gray-500">{mega.breed}</p>
              </div>
              <span className="ml-auto shrink-0 rounded-full bg-green-50 px-2.5 py-1 text-[10px] font-bold text-green-600">
                已就緒
              </span>
            </div>
          </div>

          <p className="mx-auto mt-6 max-w-xs text-xs leading-relaxed text-gray-400">
            分數由傳統加權演算法計算，不使用 AI 模型計分。
          </p>

          {loadError && (
            <div
              role="alert"
              className="mx-auto mt-4 w-full max-w-xs rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-left text-xs text-amber-800"
            >
              {loadError}
              <button
                type="button"
                onClick={onRetry}
                className="mt-2 block font-bold text-orange-700 underline"
              >
                重新載入
              </button>
            </div>
          )}

          {startError && (
            <div
              role="alert"
              className="mx-auto mt-4 w-full max-w-xs rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-left text-xs text-red-800"
            >
              {startError}
            </div>
          )}

          <div className="mt-auto pt-10">
            <StartAssessmentButton onClick={onStart} />
            <p className="mt-3 text-center text-[11px] text-gray-400">
              {SCORING_TOTAL} 題 · 約 5–8 分鐘
            </p>
            {onExitHome && (
              <button
                type="button"
                onClick={onExitHome}
                className="mt-4 w-full rounded-xl border border-gray-200 py-2.5 text-sm font-bold text-gray-500 hover:bg-gray-50"
              >
                返回首頁
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

type QuestionnaireViewProps = {
  mega: MegaDisplay;
  messages: ChatMessage[];
  currentStep: number;
  isTyping: boolean;
  isSaving: boolean;
  chatEndRef: React.RefObject<HTMLDivElement>;
  onOptionClick: (option: CBarqOption) => void;
  onExit: () => void;
};

function QuestionnaireView({
  mega,
  messages,
  currentStep,
  isTyping,
  isSaving,
  chatEndRef,
  onOptionClick,
  onExit,
}: QuestionnaireViewProps) {
  const scoringProgress = Math.min(
    Math.max(currentStep, 0),
    SCORING_TOTAL,
  );

  return (
    <div className="flex h-full flex-1 flex-col bg-[#FAFAFA]">
      <header className="z-10 flex items-center justify-between border-b border-gray-100 bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-100 text-xl shadow-sm">
            👨‍⚕️
          </div>
          <div>
            <h1 className="text-sm font-bold text-gray-800">Dr. AI 顧問</h1>
            <p className="text-[10px] font-bold text-green-500">
              ● 線上 · {mega.name}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="text-[11px] font-bold text-gray-400">
            {scoringProgress} / {SCORING_TOTAL} 題
          </span>
          <div className="h-2 w-20 overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full bg-gradient-to-r from-orange-400 to-amber-500 transition-all duration-500"
              style={{
                width: `${(scoringProgress / SCORING_TOTAL) * 100}%`,
              }}
            />
          </div>
        </div>
      </header>

      <div className="flex-1 space-y-6 overflow-y-auto p-4">
        {messages.map((msg, index) => (
          <div
            key={index}
            className={`flex flex-col animate-fade-in ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[85%] p-3.5 text-[15px] leading-relaxed shadow-sm ${
                msg.sender === 'user'
                  ? 'rounded-2xl rounded-tr-sm bg-gradient-to-br from-orange-500 to-amber-500 text-white'
                  : 'rounded-2xl rounded-tl-sm border border-gray-100 bg-white text-gray-700'
              }`}
            >
              {msg.text}
            </div>
            {msg.options && (
              <div className="mt-3 flex w-full flex-wrap gap-2 pl-1">
                {msg.options.map((opt, i) => (
                  <button
                    key={i}
                    type="button"
                    disabled={isSaving}
                    onClick={() => onOptionClick(opt)}
                    className="rounded-full border border-orange-200 bg-white px-4 py-2 text-sm font-medium text-orange-600 shadow-sm transition-all hover:bg-orange-50 active:scale-95 disabled:opacity-50"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {isTyping && <TypingIndicator />}
        {isSaving && (
          <p className="text-center text-xs font-medium text-orange-600">
            正在計算並同步 C-BARQ 分數…
          </p>
        )}
        <div ref={chatEndRef} />
      </div>

      <footer className="border-t border-gray-100 bg-white px-4 py-3">
        <button
          type="button"
          onClick={onExit}
          className="w-full rounded-xl border border-gray-200 py-2.5 text-sm font-bold text-gray-500 hover:bg-gray-50"
        >
          返回首頁
        </button>
      </footer>
    </div>
  );
}

type ReportViewProps = {
  mega: MegaDisplay;
  scores: CBarqAssessmentResultPayload | null;
  saveError: string | null;
  onRestart: () => void;
};

function ReportView({ mega, scores, saveError, onRestart }: ReportViewProps) {
  const radarDimensions = scores
    ? mapCBarqToRadarDimensions(scores.dimensions)
    : null;

  return (
    <div className="flex h-full flex-1 flex-col overflow-y-auto bg-gradient-to-br from-orange-50 via-amber-50/80 to-white px-6 pb-10 pt-10">
      <section className="text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-orange-500">
          測驗完成
        </p>
        <h2 className="mt-2 text-xl font-black text-gray-900">
          {mega.name} 的行為光譜
        </h2>
        <p className="mt-1 text-sm text-gray-500">{mega.breed}</p>
      </section>

      {radarDimensions && (
        <section className="mx-auto mt-6 w-full max-w-xs rounded-2xl border border-orange-100 bg-white/90 p-4 shadow-sm">
          <p className="mb-1 text-center text-xs font-bold text-orange-700">
            性格雷達圖（1–10）
          </p>
          <PersonalityRadarChart
            dimensions={radarDimensions}
            petName={mega.name}
            height={220}
          />
        </section>
      )}

      {scores && (
        <div className="mx-auto mt-4 w-full max-w-xs rounded-2xl border border-orange-100 bg-white/90 p-4 shadow-sm">
          <p className="mb-3 text-xs font-bold text-orange-700">
            C-BARQ 維度分數（1–10）
          </p>
          <ul className="space-y-1.5 text-left text-xs text-gray-600">
            {Object.entries(scores.dimensions).map(([key, value]) => (
              <li key={key} className="flex justify-between gap-2">
                <span className="truncate">{formatDimensionLabel(key)}</span>
                <span className="font-bold text-gray-900">{value}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {saveError && (
        <div
          role="alert"
          className="mx-auto mt-4 w-full max-w-xs rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          {saveError}
        </div>
      )}

      <StreamingReport petName={mega.name} isActive />

      <button
        type="button"
        onClick={onRestart}
        className="mx-auto mt-8 w-full max-w-xs rounded-2xl border border-orange-200 bg-white py-3 text-sm font-bold text-orange-700 shadow-sm transition-all hover:bg-orange-50 active:scale-[0.98]"
      >
        返回首頁
      </button>
    </div>
  );
}

function formatDimensionLabel(key: string): string {
  const labels: Record<string, string> = {
    stranger_directed_aggression: '陌生人攻擊性',
    owner_directed_aggression: '飼主攻擊性',
    dog_directed_aggression: '對狗攻擊性',
    dog_fear: '對狗恐懼',
    separation_related_problems: '分離問題',
    excitability: '興奮性',
    attachment_attention_seeking: '黏人／尋求關注',
  };
  return labels[key] ?? key;
}

function StartAssessmentButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative w-full overflow-hidden rounded-2xl bg-gray-900 py-4 text-base font-bold text-white shadow-lg shadow-gray-900/20 transition-all duration-300 hover:-translate-y-0.5 hover:bg-gray-800 hover:shadow-xl hover:shadow-orange-500/25 active:translate-y-0 active:scale-[0.98]"
    >
      <span
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 group-hover:translate-x-full"
        aria-hidden
      />
      <span className="relative flex items-center justify-center gap-2">
        開始測驗
        <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">
          →
        </span>
      </span>
    </button>
  );
}

function TypingIndicator() {
  return (
    <div className="flex items-start">
      <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm border border-gray-100 bg-white px-4 py-3.5 shadow-sm">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-2 w-2 rounded-full bg-gray-300"
            style={{
              animation: 'typing 1.4s infinite ease-in-out both',
              animationDelay: `${i * 0.16 - 0.32}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

function AssessmentSkeleton() {
  return (
    <div className="flex h-full flex-1 flex-col gap-5 px-6 pt-12">
      <div className="mx-auto h-24 w-24 animate-pulse rounded-[1.75rem] bg-orange-100" />
      <div className="mx-auto h-7 w-56 animate-pulse rounded-lg bg-gray-200" />
      <div className="mx-auto mt-4 h-20 w-full max-w-xs animate-pulse rounded-2xl bg-white/90" />
      <div className="mx-auto mt-auto mb-10 h-14 w-full animate-pulse rounded-2xl bg-gray-200" />
    </div>
  );
}
