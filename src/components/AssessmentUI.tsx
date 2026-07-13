import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PersonalityRadarChart from '@/components/charts/PersonalityRadarChart';
import PetMbtiTypeIllustration from '@/components/assessment/PetMbtiTypeIllustration';
import StreamingReport from '@/components/StreamingReport';
import {
  C_BARQ_QUESTIONS,
  C_BARQ_SCORING_QUESTIONS,
  formatScenarioAnswerLabel,
  type CBarqOption,
} from '@/data/cBarqQuestions';
import {
  accumulateFromHistory,
  countScoringAnswers,
  rebuildMessagesToStep,
  type StepAnswer,
} from '@/lib/assessment/rebuildAssessmentSession';
import { useAuth } from '@/hooks/useAuth';
import { useActivePet } from '@/context/ActivePetContext';
import PetSelectorCard from '@/components/pets/PetSelectorCarouselCard';
import PetAvatar from '@/components/pets/PetAvatar';
import {
  finalizeCBarqScores,
  normalizeCBarqDimensions,
  type CBarqAssessmentResultPayload,
  type DimensionAccumulator,
} from '@/lib/cBarqScoring';
import { composeCBarqReportSummary } from '@/lib/assessment/composeCBarqReportSummary';
import { composePetMbtiNarrative } from '@/lib/assessment/composePetMbtiNarrative';
import { derivePetMbtiFromCBarq } from '@/lib/assessment/derivePetMbtiType';
import {
  getPetMbtiProfile,
} from '@/data/petMbtiMatrix';
import {
  C_BARQ_DIMENSIONS,
  C_BARQ_GROUP_LABEL_ZH,
  type CBarqDimensionGroup,
} from '@/data/cBarqDimensions';
import {
  classifyCBarqScore,
  C_BARQ_SEVERITY_BAND_ZH,
  formatDimensionLabel,
  mapCBarqToRadarDimensions,
} from '@/lib/mapCBarqToRadar';
import { getErrorMessage, MEGA_PET_NAME } from '@/lib/fetchMegaPet';
import { saveAssessmentCompletion } from '@/lib/saveAssessmentScores';
import type { AssessmentAnswerInput } from '@/lib/saveAssessmentScores';
import { saveAssessmentAnswer } from '@/lib/assessment/saveAssessmentAnswer';
import {
  fetchInProgressAssessment,
  type InProgressAssessment,
} from '@/lib/assessment/fetchInProgressAssessment';
import { restoreAssessmentFromResponses } from '@/lib/assessment/restoreAssessmentFromResponses';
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
  const {
    activePet,
    pets,
    setActivePetId,
    isLoading: petsLoading,
    error: petsError,
    reload: reloadPets,
  } = useActivePet();

  const [stage, setStage] = useState<AssessmentStage>('welcome');
  const [mega, setMega] = useState<MegaDisplay>(DEFAULT_MEGA);
  const [petRow, setPetRow] = useState<PetRow | null>(null);
  const [assessmentId, setAssessmentId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loadStatus, setLoadStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [loadError, setLoadError] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [finalScores, setFinalScores] =
    useState<CBarqAssessmentResultPayload | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [answerHistory, setAnswerHistory] = useState<Map<number, StepAnswer>>(
    () => new Map(),
  );

  const chatEndRef = useRef<HTMLDivElement>(null);
  const skipTypingRef = useRef(false);

  const syncActivePet = useCallback(async () => {
    setLoadError(null);

    const clientStatus = await verifySupabaseClient(supabase);
    if (clientStatus.state === 'error') {
      setLoadStatus('error');
      setLoadError(clientStatus.message);
      return;
    }

    if (!supabase || !user) {
      setMega(DEFAULT_MEGA);
      setPetRow(null);
      setLoadStatus('ready');
      return;
    }

    if (petsLoading) {
      setLoadStatus('loading');
      return;
    }

    if (!activePet) {
      setMega(DEFAULT_MEGA);
      setPetRow(null);
      setLoadStatus('ready');
      setLoadError(petsError ?? '您的帳號尚未綁定任何寵物');
      return;
    }

    setPetRow(activePet);
    setMega({
      name: activePet.name,
      breed: activePet.breed_name_zh?.trim() || '品種未設定',
    });
    setLoadStatus('ready');
  }, [supabase, user, activePet, petsLoading, petsError]);

  useEffect(() => {
    void syncActivePet();
  }, [syncActivePet]);

  const handleSelectPet = (petId: string) => {
    setActivePetId(petId);
    setStartError(null);
  };

  const handleRetryLoad = () => {
    void reloadPets();
  };

  useEffect(() => {
    if (stage !== 'questionnaire') return;
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, stage]);

  useEffect(() => {
    if (stage !== 'questionnaire') return;
    if (currentStep >= TOTAL_STEPS) return;

    if (skipTypingRef.current) {
      skipTypingRef.current = false;
      const q = C_BARQ_QUESTIONS[currentStep];
      setMessages((prev) => [
        ...prev,
        { sender: 'ai', text: q.text, options: q.options },
      ]);
      return;
    }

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
  }, [currentStep, stage]);

  const completeAssessment = useCallback(
    async (
      accumulator: DimensionAccumulator,
      responses: AssessmentAnswerInput[],
    ) => {
      setIsSaving(true);
      setSaveError(null);

      const scores = finalizeCBarqScores(accumulator);
      setFinalScores(scores);

      try {
        if (assessmentId && sessionId && petRow && supabase) {
          const { mbtiType } = await saveAssessmentCompletion(
            {
              assessmentId,
              sessionId,
              petId: petRow.id,
              scores,
              responses,
            },
            supabase,
          );
          trackEvent(AnalyticsEvents.ASSESSMENT_SCORES_SAVED, {
            assessment_id: assessmentId,
            session_id: sessionId,
            pet_name: mega.name,
            mbti_type: mbtiType,
          });
          trackEvent(AnalyticsEvents.PET_MBTI_DERIVED, {
            pet_id: petRow.id,
            mbti_type: mbtiType,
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
    [assessmentId, sessionId, supabase, mega.name, petRow],
  );

  const [startError, setStartError] = useState<string | null>(null);
  const [inProgress, setInProgress] = useState<InProgressAssessment | null>(null);
  const [resumeLoading, setResumeLoading] = useState(false);

  useEffect(() => {
    if (stage !== 'welcome' || !supabase || !petRow) {
      setInProgress(null);
      return;
    }

    void (async () => {
      try {
        const pending = await fetchInProgressAssessment(supabase, petRow.id);
        setInProgress(pending);
      } catch {
        setInProgress(null);
      }
    })();
  }, [stage, supabase, petRow]);

  const handleStartAssessment = async () => {
    setStartError(null);
    setFinalScores(null);
    setSaveError(null);
    setMessages([]);
    setCurrentStep(0);
    setAnswerHistory(new Map());

    if (!user) {
      setStartError('請先登入後再開始測驗，以符合 RLS 資料安全政策。');
      return;
    }

    if (!petRow || !supabase) {
      setStartError('無法載入寵物資料，請稍後再試。');
      return;
    }

    try {
      const { assessmentId: newId, sessionId: newSessionId } =
        await startPetMbtiAssessment(petRow, supabase);
      setAssessmentId(newId);
      setSessionId(newSessionId);
      setStage('questionnaire');
    } catch (error) {
      setAssessmentId(null);
      setSessionId(null);
      setStartError(getErrorMessage(error));
    }
  };

  const handleResumeAssessment = async () => {
    if (!inProgress || !supabase) return;
    setResumeLoading(true);
    setStartError(null);

    try {
      const restored = restoreAssessmentFromResponses(inProgress.responses);
      setAssessmentId(inProgress.record.id);
      setSessionId(inProgress.session.id);
      setAnswerHistory(restored.history);
      setCurrentStep(restored.currentStep);
      setMessages(restored.messages);
      setFinalScores(null);
      setSaveError(null);
      skipTypingRef.current = true;
      setStage('questionnaire');

      trackEvent(AnalyticsEvents.ASSESSMENT_RESUMED, {
        assessment_id: inProgress.record.id,
        session_id: inProgress.session.id,
        answered_count: inProgress.answeredCount,
      });
    } catch (error) {
      setStartError(getErrorMessage(error));
    } finally {
      setResumeLoading(false);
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

    const response: AssessmentAnswerInput = {
      questionId: question.id,
      questionFramework: 'C-BARQ',
      responseValue: option.value,
    };

    const newHistory = new Map(answerHistory);
    newHistory.set(currentStep, { option, response });
    for (let step = currentStep + 1; step < TOTAL_STEPS; step++) {
      newHistory.delete(step);
    }
    setAnswerHistory(newHistory);

    const { accumulator: nextAccumulator, responses: nextResponses } =
      accumulateFromHistory(newHistory);

    setMessages((prev) => {
      const next = [...prev];
      if (next.length > 0) {
        next[next.length - 1] = { ...next[next.length - 1], options: null };
      }
      return [
        ...next,
        {
          sender: 'user',
          text: question.isIntro
            ? option.label
            : formatScenarioAnswerLabel(option),
        },
      ];
    });

    const nextStep = currentStep + 1;
    setCurrentStep(nextStep);

    if (sessionId && supabase) {
      void saveAssessmentAnswer(supabase, sessionId, response).catch(() => {
        /* 續答儲存失敗不阻斷 UI，完成時會再次 upsert */
      });
    }

    if (nextStep === TOTAL_STEPS) {
      void completeAssessment(nextAccumulator, nextResponses);
    }
  };

  const handleGoBack = () => {
    if (currentStep <= 0 || isSaving || isTyping) return;

    const targetStep = currentStep - 1;
    const newHistory = new Map(answerHistory);
    for (let step = targetStep; step < TOTAL_STEPS; step++) {
      newHistory.delete(step);
    }

    setAnswerHistory(newHistory);
    setMessages(rebuildMessagesToStep(newHistory, targetStep));
    skipTypingRef.current = true;
    setCurrentStep(targetStep);
  };

  const handleRestart = () => {
    setStage('welcome');
    setMessages([]);
    setCurrentStep(0);
    setAnswerHistory(new Map());
    setFinalScores(null);
    setAssessmentId(null);
    setSessionId(null);
    setSaveError(null);
  };

  if (loadStatus === 'loading' || petsLoading) {
    return <AssessmentSkeleton />;
  }

  if (stage === 'welcome') {
    return (
      <WelcomeStaticView
        mega={mega}
        pets={pets}
        activePet={activePet}
        loadError={loadError}
        startError={startError}
        inProgress={inProgress}
        resumeLoading={resumeLoading}
        onStart={handleStartAssessment}
        onResume={() => void handleResumeAssessment()}
        onSelectPet={handleSelectPet}
        onRetry={handleRetryLoad}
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
        answeredCount={countScoringAnswers(answerHistory)}
        isTyping={isTyping}
        isSaving={isSaving}
        chatEndRef={chatEndRef}
        onOptionClick={handleOptionClick}
        onGoBack={handleGoBack}
        onExit={handleExitHome}
      />
    );
  }

  return (
    <ReportView
      mega={mega}
      scores={finalScores}
      saveError={saveError}
      assessmentId={assessmentId}
      onRestart={handleExitHome}
    />
  );
}

type WelcomeStaticViewProps = {
  mega: MegaDisplay;
  pets: PetRow[];
  activePet: PetRow | null;
  loadError: string | null;
  startError?: string | null;
  inProgress?: InProgressAssessment | null;
  resumeLoading?: boolean;
  onStart: () => void;
  onResume?: () => void;
  onSelectPet: (petId: string) => void;
  onRetry: () => void;
  onExitHome?: () => void;
};

function WelcomeStaticView({
  mega,
  pets,
  activePet,
  loadError,
  startError,
  inProgress,
  resumeLoading,
  onStart,
  onResume,
  onSelectPet,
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

          {activePet ? (
            <PetSelectorCard
              pets={pets}
              activePet={activePet}
              onSelect={onSelectPet}
            />
          ) : (
            <div className="mx-auto mt-8 w-full max-w-xs rounded-2xl border border-orange-100/90 bg-white/80 p-4 text-left shadow-sm backdrop-blur-sm">
              <div className="flex items-center gap-3">
                <PetAvatar name={mega.name} size="md" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-400">目前測驗對象</p>
                  <p className="truncate text-base font-bold text-gray-900">
                    {mega.name}
                  </p>
                  <p className="truncate text-xs text-gray-500">{mega.breed}</p>
                </div>
              </div>
            </div>
          )}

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

          {inProgress && inProgress.answeredCount > 0 && (
            <div className="mx-auto mt-4 w-full max-w-xs rounded-2xl border border-violet-100 bg-violet-50/80 p-4 text-left shadow-sm">
              <p className="text-xs font-bold text-violet-700">發現進行中的測驗</p>
              <p className="mt-1 text-[11px] leading-relaxed text-violet-900/80">
                已作答 {inProgress.answeredCount} 題，可從上次進度繼續。
              </p>
              <button
                type="button"
                disabled={resumeLoading}
                onClick={onResume}
                className="mt-3 w-full rounded-xl bg-violet-600 py-2.5 text-sm font-bold text-white disabled:opacity-60"
              >
                {resumeLoading ? '還原中…' : '繼續上次測驗'}
              </button>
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

type ScenarioOptionsProps = {
  options: CBarqOption[];
  disabled?: boolean;
  onSelect: (option: CBarqOption) => void;
};

function ScenarioOptions({ options, disabled, onSelect }: ScenarioOptionsProps) {
  return (
    <div className="mt-3 flex w-full max-w-[300px] flex-col gap-2 pl-1">
      {options.map((opt) => (
        <button
          key={opt.key ?? opt.value}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(opt)}
          className="flex w-full items-start gap-2.5 rounded-xl border border-orange-200 bg-white px-3 py-2.5 text-left text-sm leading-snug text-gray-700 shadow-sm transition-all hover:border-orange-300 hover:bg-orange-50 active:scale-[0.99] disabled:opacity-50"
        >
          {opt.key && (
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-xs font-black text-orange-700">
              {opt.key}
            </span>
          )}
          <span>{opt.label}</span>
        </button>
      ))}
    </div>
  );
}

type QuestionnaireViewProps = {
  mega: MegaDisplay;
  messages: ChatMessage[];
  currentStep: number;
  answeredCount: number;
  isTyping: boolean;
  isSaving: boolean;
  chatEndRef: React.RefObject<HTMLDivElement>;
  onOptionClick: (option: CBarqOption) => void;
  onGoBack: () => void;
  onExit: () => void;
};

function AssessmentProgressBar({
  currentStep,
  answeredCount,
}: {
  currentStep: number;
  answeredCount: number;
}) {
  const onIntro = currentStep === 0;
  const currentQuestion = onIntro ? 0 : currentStep;
  const completedSegments = onIntro ? 0 : Math.max(0, currentStep - 1);
  const progressPercent = (completedSegments / SCORING_TOTAL) * 100;

  return (
    <div className="border-b border-orange-100 bg-gradient-to-r from-orange-50/80 to-white px-4 py-3">
      <div className="flex items-center justify-between text-[11px] font-bold text-gray-600">
        <span>答卷進度</span>
        <span className="text-orange-700">
          {onIntro
            ? `0 / ${SCORING_TOTAL} 題`
            : `第 ${currentQuestion} 題 · 已完成 ${answeredCount} / ${SCORING_TOTAL}`}
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
        <div
          className="h-full rounded-full bg-gradient-to-r from-orange-400 to-amber-500 transition-all duration-500"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
      <div className="mt-2 flex gap-1">
        {Array.from({ length: SCORING_TOTAL }, (_, index) => {
          const questionNo = index + 1;
          const isDone = questionNo <= completedSegments;
          const isCurrent = !onIntro && questionNo === currentQuestion;
          return (
            <div
              key={questionNo}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                isDone
                  ? 'bg-orange-400'
                  : isCurrent
                    ? 'bg-amber-300 ring-1 ring-orange-300'
                    : 'bg-gray-200'
              }`}
              title={`第 ${questionNo} 題`}
            />
          );
        })}
      </div>
    </div>
  );
}

function QuestionnaireView({
  mega,
  messages,
  currentStep,
  answeredCount,
  isTyping,
  isSaving,
  chatEndRef,
  onOptionClick,
  onGoBack,
  onExit,
}: QuestionnaireViewProps) {
  const canGoBack = currentStep > 0 && !isSaving && !isTyping;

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
      </header>

      <AssessmentProgressBar
        currentStep={currentStep}
        answeredCount={answeredCount}
      />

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
              msg.options.some((o) => o.signals) ? (
                <ScenarioOptions
                  options={msg.options}
                  disabled={isSaving}
                  onSelect={onOptionClick}
                />
              ) : (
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
              )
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
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onGoBack}
            disabled={!canGoBack}
            className="flex-1 rounded-xl border border-orange-200 py-2.5 text-sm font-bold text-orange-700 transition-all hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            ← 上一題
          </button>
          <button
            type="button"
            onClick={onExit}
            className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-bold text-gray-500 hover:bg-gray-50"
          >
            返回首頁
          </button>
        </div>
      </footer>
    </div>
  );
}

type ReportViewProps = {
  mega: MegaDisplay;
  scores: CBarqAssessmentResultPayload | null;
  saveError: string | null;
  assessmentId: string | null;
  onRestart: () => void;
};

function ReportView({
  mega,
  scores,
  saveError,
  assessmentId,
  onRestart,
}: ReportViewProps) {
  const normalizedDimensions = scores
    ? normalizeCBarqDimensions(scores.dimensions)
    : null;
  const radarDimensions = normalizedDimensions
    ? mapCBarqToRadarDimensions(normalizedDimensions)
    : null;
  const reportSummary =
    normalizedDimensions && mega.name
      ? composeCBarqReportSummary(mega.name, normalizedDimensions)
      : null;
  const petMbtiDerivation = normalizedDimensions
    ? derivePetMbtiFromCBarq(normalizedDimensions)
    : null;
  const petMbtiProfile = petMbtiDerivation
    ? getPetMbtiProfile(petMbtiDerivation.mbtiType)
    : null;
  const petMbtiNarrative =
    normalizedDimensions && petMbtiDerivation
      ? composePetMbtiNarrative(
          mega.name,
          petMbtiDerivation,
          normalizedDimensions,
          radarDimensions,
        )
      : null;

  const groupedDimensions = C_BARQ_DIMENSIONS.reduce(
    (acc, meta) => {
      if (!normalizedDimensions) return acc;
      const entry = {
        key: meta.key,
        label: meta.labelZh,
        definition: meta.definitionZh,
        score: normalizedDimensions[meta.key],
        band: C_BARQ_SEVERITY_BAND_ZH[classifyCBarqScore(normalizedDimensions[meta.key])],
      };
      acc[meta.group].push(entry);
      return acc;
    },
    {
      aggression: [] as Array<{
        key: string;
        label: string;
        definition: string;
        score: number;
        band: string;
      }>,
      fear: [] as Array<{
        key: string;
        label: string;
        definition: string;
        score: number;
        band: string;
      }>,
      temperament: [] as Array<{
        key: string;
        label: string;
        definition: string;
        score: number;
        band: string;
      }>,
    },
  );

  return (
    <div className="flex h-full flex-1 flex-col overflow-y-auto bg-gradient-to-br from-orange-50 via-amber-50/80 to-white px-6 pb-10 pt-10">
      <section className="text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-orange-500">
          PET-MBTI · C-BARQ 測驗完成
        </p>
        <h2 className="mt-2 text-xl font-black text-gray-900">
          {mega.name} 的行為光譜
        </h2>
        <p className="mt-1 text-sm text-gray-500">{mega.breed}</p>
        <p className="mt-2 text-[10px] leading-relaxed text-gray-400">
          14 子量表 → 四軸打分 → 16 型 PET-MBTI 人格矩陣
        </p>
      </section>

      {petMbtiProfile && petMbtiDerivation && (
        <section className="mx-auto mt-5 w-full max-w-xs rounded-2xl border-2 border-orange-300 bg-gradient-to-br from-orange-100 via-white to-amber-50 p-4 shadow-md">
          <p className="text-[10px] font-bold uppercase tracking-wider text-orange-600">
            {petMbtiProfile.tribeLabelZh}
          </p>
          <p className="mt-1 text-2xl font-black tracking-tight text-gray-900">
            {petMbtiDerivation.mbtiType}
          </p>
          <p className="text-sm font-bold text-orange-800">
            {petMbtiProfile.titleZh}
          </p>
          <blockquote className="mt-2 text-xs italic leading-relaxed text-gray-600">
            「{petMbtiProfile.socialVoiceZh}」
          </blockquote>
          <div className="mt-3 flex justify-center">
            <PetMbtiTypeIllustration
              typeCode={petMbtiDerivation.mbtiType}
              size="lg"
            />
          </div>
          {petMbtiNarrative && (
            <>
              <p className="mt-3 text-xs font-bold leading-relaxed text-gray-800">
                {petMbtiNarrative.matrixSummary}
              </p>
              {petMbtiNarrative.traitKeywords.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {petMbtiNarrative.traitKeywords.map((keyword) => (
                    <span
                      key={keyword}
                      className="rounded-full bg-orange-200/60 px-2 py-0.5 text-[10px] font-medium text-orange-900"
                    >
                      {keyword}
                    </span>
                  ))}
                </div>
              )}
            </>
          )}
          <p className="mt-2 text-xs leading-relaxed text-gray-600">
            {petMbtiProfile.behavioralTraitsZh}
          </p>
          {petMbtiNarrative && (
            <div className="mt-3 space-y-2 rounded-xl border border-orange-100 bg-white/70 p-3 text-left">
              <div>
                <p className="text-[10px] font-bold text-orange-700">特質深度解析</p>
                <p className="mt-1 text-[11px] leading-relaxed text-gray-600">
                  {petMbtiNarrative.personalityParagraph}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-orange-700">日常行為表現</p>
                <p className="mt-1 text-[11px] leading-relaxed text-gray-600">
                  {petMbtiNarrative.behaviorParagraph}
                </p>
              </div>
            </div>
          )}
          <div className="mt-4 space-y-3">
            <p className="text-[10px] font-bold text-gray-500">四軸人格輪廓</p>
            {petMbtiNarrative?.axisInsights.map((axisInsight) => (
              <div key={axisInsight.axis}>
                <div className="flex justify-between text-[10px] text-gray-600">
                  <span>
                    {axisInsight.dimensionTitle} · {axisInsight.poleLabel}
                  </span>
                  <span className="font-bold text-gray-900">
                    {axisInsight.score}/10
                  </span>
                </div>
                <p className="mt-0.5 text-[10px] leading-relaxed text-gray-500">
                  {axisInsight.poleTraits.join(' · ')}
                </p>
                <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-orange-400 to-amber-500 transition-all"
                    style={{ width: `${axisInsight.score * 10}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {reportSummary && (
        <section className="mx-auto mt-5 w-full max-w-xs rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50 to-white p-4 shadow-sm">
          <p className="text-sm font-bold text-gray-900">{reportSummary.headline}</p>
          <p className="mt-2 text-xs leading-relaxed text-gray-600">
            {reportSummary.overview}
          </p>
          <div className="mt-3 space-y-2">
            <div>
              <p className="text-[10px] font-bold text-orange-700">行為特質輪廓</p>
              <p className="mt-1 text-[11px] leading-relaxed text-gray-600">
                {reportSummary.traitNarrative}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-orange-700">可觀察的日常行為</p>
              <p className="mt-1 text-[11px] leading-relaxed text-gray-600">
                {reportSummary.behaviorNarrative}
              </p>
            </div>
          </div>
          {reportSummary.elevatedSubscales.length > 0 && (
            <div className="mt-3">
              <p className="text-[10px] font-bold text-amber-800">需留意面向</p>
              <ul className="mt-1 space-y-2">
                {reportSummary.elevatedSubscales.slice(0, 3).map((item) => (
                  <li key={item.key} className="text-[10px] text-gray-600">
                    <span className="font-bold text-gray-800">
                      {item.labelZh} {item.score}/10
                    </span>
                    <p className="mt-0.5 text-gray-500">{item.behaviorDescription}</p>
                    <p className="mt-0.5 text-orange-600">{item.actionHint}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {radarDimensions && (
        <section className="mx-auto mt-6 w-full max-w-xs rounded-2xl border border-orange-100 bg-white/90 p-4 shadow-sm">
          <p className="mb-1 text-center text-xs font-bold text-orange-700">
            行為雷達圖（1–10）
          </p>
          <PersonalityRadarChart
            dimensions={radarDimensions}
            petName={mega.name}
            height={220}
          />
        </section>
      )}

      {normalizedDimensions &&
        (['aggression', 'fear', 'temperament'] as CBarqDimensionGroup[]).map(
          (group) => (
            <div
              key={group}
              className="mx-auto mt-4 w-full max-w-xs rounded-2xl border border-orange-100 bg-white/90 p-4 shadow-sm"
            >
              <p className="mb-2 text-xs font-bold text-orange-700">
                {C_BARQ_GROUP_LABEL_ZH[group]}
              </p>
              <ul className="space-y-2 text-left text-xs text-gray-600">
                {groupedDimensions[group].map((item) => (
                  <li key={item.key}>
                    <div className="flex justify-between gap-2">
                      <span className="font-medium text-gray-800">{item.label}</span>
                      <span className="shrink-0 font-bold text-gray-900">
                        {item.score}/10
                      </span>
                    </div>
                    <p className="text-[10px] text-gray-400">{item.definition}</p>
                    {reportSummary?.insights.find((i) => i.key === item.key) && (
                      <>
                        <p className="mt-0.5 text-[10px] leading-relaxed text-gray-500">
                          {
                            reportSummary.insights.find((i) => i.key === item.key)
                              ?.traitDescription
                          }
                        </p>
                        <p className="mt-0.5 text-[10px] leading-relaxed text-gray-600">
                          {
                            reportSummary.insights.find((i) => i.key === item.key)
                              ?.behaviorDescription
                          }
                        </p>
                      </>
                    )}
                    <p className="text-[10px] text-orange-600">{item.band}</p>
                  </li>
                ))}
              </ul>
            </div>
          ),
        )}

      {scores && (
        <div className="mx-auto mt-4 w-full max-w-xs rounded-2xl border border-gray-100 bg-white/80 p-3 shadow-sm">
          <p className="mb-2 text-[10px] font-bold text-gray-500">子量表分數總覽</p>
          <ul className="space-y-1 text-left text-[10px] text-gray-600">
            {Object.entries(normalizeCBarqDimensions(scores.dimensions)).map(
              ([key, value]) => (
                <li key={key} className="flex justify-between gap-2">
                  <span className="truncate">{formatDimensionLabel(key)}</span>
                  <span className="font-bold text-gray-900">{value}</span>
                </li>
              ),
            )}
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

      <StreamingReport
        petName={mega.name}
        isActive
        sections={petMbtiNarrative?.streamingSections}
        mbtiType={petMbtiDerivation?.mbtiType}
        titleZh={petMbtiProfile?.titleZh}
        behavioralTraitsZh={petMbtiProfile?.behavioralTraitsZh}
      />

      {assessmentId && (
        <Link
          to={`/assessments/${assessmentId}`}
          className="mx-auto mt-6 block w-full max-w-xs rounded-2xl border border-violet-200 bg-violet-50 py-3 text-center text-sm font-bold text-violet-800 shadow-sm"
        >
          查看本次測驗紀錄
        </Link>
      )}

      <Link
        to="/assessments"
        className="mx-auto mt-3 block w-full max-w-xs rounded-2xl border border-orange-200 bg-white py-3 text-center text-sm font-bold text-orange-700 shadow-sm"
      >
        歷次測驗列表
      </Link>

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
