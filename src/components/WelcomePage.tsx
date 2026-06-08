import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchMegaPet, getErrorMessage } from '@/lib/fetchMegaPet';
import { startPetMbtiAssessment } from '@/lib/startPetMbtiAssessment';
import type { StartAssessmentResult } from '@/lib/startPetMbtiAssessment';
import { getSupabaseClient } from '@/lib/supabaseClient';
import { verifySupabaseClient } from '@/lib/verifySupabaseClient';
import { trackEvent } from '@/lib/analytics';
import type { PetRow } from '@/types/database';
import AuthPanel from '@/components/AuthPanel';
import type { User } from '@supabase/supabase-js';

const MEGA_PET_NAME = 'Mega';
const REQUEST_TIMEOUT_MS = 8_000;

type PageStatus = 'loading' | 'ready' | 'error';

type WelcomePageProps = {
  onAssessmentStarted?: (result: StartAssessmentResult, petName: string) => void;
};

async function withTimeout<T>(promise: PromiseLike<T>, ms: number): Promise<T> {
  let timer: number | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => {
      reject(new Error('資料讀取逾時，請稍後再試'));
    }, ms);
  });

  try {
    return await Promise.race([Promise.resolve(promise), timeoutPromise]);
  } catch (error) {
    throw error instanceof Error ? error : new Error('無法連線至資料庫');
  } finally {
    if (timer !== undefined) window.clearTimeout(timer);
  }
}

export default function WelcomePage({ onAssessmentStarted }: WelcomePageProps) {
  const supabase = useMemo(() => getSupabaseClient(), []);

  const [status, setStatus] = useState<PageStatus>('loading');
  const [pet, setPet] = useState<PetRow | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);

  const loadMegaPet = useCallback(async () => {
    setStatus('loading');
    setErrorMessage(null);
    setStartError(null);
    setPet(null);

    const clientStatus = await verifySupabaseClient(supabase);

    if (clientStatus.state === 'error') {
      setStatus('error');
      setErrorMessage(clientStatus.message);
      return;
    }

    if (!supabase) {
      setStatus('error');
      setErrorMessage('Supabase Client 尚未建立，請檢查環境變數設定');
      return;
    }

    try {
      const ownerId = authUser?.id ?? null;
      const data = await withTimeout(
        fetchMegaPet(supabase, ownerId),
        REQUEST_TIMEOUT_MS,
      );
      setPet(data);
      setStatus('ready');
    } catch (error) {
      setStatus('error');
      setErrorMessage(getErrorMessage(error));
    }
  }, [supabase, authUser?.id]);

  useEffect(() => {
    loadMegaPet();
  }, [loadMegaPet]);

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data: { session } }) => {
      setAuthUser(session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthUser(session?.user ?? null);
      if (session?.user) setStartError(null);
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  const handleStartAssessment = async () => {
    if (!pet) return;

    if (!authUser) {
      setStartError('請先登入後再開始測驗，以符合 RLS 資料安全政策。');
      return;
    }

    setIsStarting(true);
    setStartError(null);
    trackEvent('pet_mbti_welcome_start_clicked', { pet_name: pet.name });

    try {
      const result = await startPetMbtiAssessment(pet, supabase ?? undefined);
      onAssessmentStarted?.(result, pet.name);
    } catch (error) {
      setStartError(getErrorMessage(error));
    } finally {
      setIsStarting(false);
    }
  };

  if (status === 'loading') {
    return <WelcomeSkeleton />;
  }

  if (status === 'error') {
    return (
      <WelcomeError
        message={errorMessage ?? '發生未知錯誤'}
        onRetry={loadMegaPet}
      />
    );
  }

  return (
    <div className="flex h-full flex-1 flex-col overflow-hidden bg-gradient-to-br from-orange-50 via-amber-50/80 to-white">
      <div className="flex flex-1 flex-col overflow-y-auto px-6 pb-10 pt-12">
        <section className="animate-fade-in flex flex-1 flex-col text-center">
          {/* Hero */}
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
            PET-MBTI
          </p>
          <h1 className="text-[1.65rem] font-black leading-snug tracking-tight text-gray-900">
            AnimaLink: 解碼寵物心靈
          </h1>
          <p className="mx-auto mt-4 max-w-[17rem] text-sm leading-relaxed text-gray-600">
            透過科學量表，理解{' '}
            <span className="font-bold text-orange-600">{pet?.name ?? MEGA_PET_NAME}</span>
            {' '}的行為密碼
          </p>

          {/* Mega 寵物卡片 */}
          {pet && (
            <div className="mx-auto mt-8 w-full max-w-xs rounded-2xl border border-orange-100/90 bg-white/80 p-4 text-left shadow-sm backdrop-blur-sm transition-shadow duration-300 hover:shadow-md">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-100 to-amber-50 text-2xl">
                  🐕
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-400">目前測驗對象</p>
                  <p className="truncate text-base font-bold text-gray-900">
                    {pet.name}
                  </p>
                  <p className="truncate text-xs text-gray-500">
                    {authUser ? '您的測驗對象' : '基準測試案例 · 登入後將載入您的 Mega'} · PET-MBTI
                  </p>
                </div>
                <span className="ml-auto shrink-0 rounded-full bg-green-50 px-2.5 py-1 text-[10px] font-bold text-green-600">
                  已就緒
                </span>
              </div>
            </div>
          )}

          <p className="mx-auto mt-6 max-w-xs text-xs leading-relaxed text-gray-400">
            所有分析結果僅描述寵物本身，不會與飼主性格混淆。
          </p>

          {authUser ? (
            <div className="mx-auto mt-3 flex items-center justify-center gap-2">
              <p className="text-[11px] font-medium text-green-600">
                已登入：{authUser.email}
              </p>
              <button
                type="button"
                onClick={() => supabase?.auth.signOut()}
                className="text-[10px] font-bold text-gray-400 underline hover:text-gray-600"
              >
                登出
              </button>
            </div>
          ) : (
            <>
              <p className="mx-auto mt-3 text-[11px] font-medium text-amber-700">
                開始測驗前請先登入，以符合 RLS 資料安全政策
              </p>
              <AuthPanel onAuthenticated={() => setStartError(null)} />
            </>
          )}

          {startError && (
            <div
              role="alert"
              className="mx-auto mt-4 w-full max-w-xs rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-left text-sm text-amber-800"
            >
              {startError}
            </div>
          )}

          <div className="mt-auto pt-10">
            <StartAssessmentButton
              onClick={handleStartAssessment}
              disabled={isStarting}
              loading={isStarting}
            />
            <p className="mt-3 text-center text-[11px] text-gray-400">
              約 5–8 分鐘 · 分步引導，隨時可暫停
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

type StartAssessmentButtonProps = {
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
};

function StartAssessmentButton({
  onClick,
  disabled,
  loading,
}: StartAssessmentButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group relative w-full overflow-hidden rounded-2xl bg-gray-900 py-4 text-base font-bold text-white shadow-lg shadow-gray-900/20 transition-all duration-300 hover:-translate-y-0.5 hover:bg-gray-800 hover:shadow-xl hover:shadow-orange-500/25 active:translate-y-0 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
    >
      <span
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 group-hover:translate-x-full"
        aria-hidden
      />
      <span className="relative flex items-center justify-center gap-2">
        {loading ? '建立測驗紀錄…' : '開始測驗'}
        <span
          className="inline-block transition-transform duration-300 group-hover:translate-x-1"
          aria-hidden
        >
          →
        </span>
      </span>
    </button>
  );
}

type WelcomeErrorProps = {
  message: string;
  onRetry: () => void;
};

function WelcomeError({ message, onRetry }: WelcomeErrorProps) {
  return (
    <div className="flex h-full flex-1 flex-col items-center justify-center bg-gradient-to-br from-orange-50 to-white px-8">
      <div
        role="alert"
        className="w-full max-w-sm animate-fade-in rounded-3xl border border-orange-100 bg-white p-8 text-center shadow-lg shadow-orange-100/50"
      >
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-2xl">
          ☁️
        </div>
        <h2 className="text-lg font-bold text-gray-900">暫時無法載入資料</h2>
        <p className="mt-2 text-sm leading-relaxed text-gray-500">{message}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-6 w-full rounded-xl border border-orange-200 bg-orange-50 py-3 text-sm font-bold text-orange-700 transition-all hover:bg-orange-100 active:scale-[0.98]"
        >
          重新連線
        </button>
      </div>
    </div>
  );
}

function WelcomeSkeleton() {
  return (
    <div
      className="flex h-full flex-1 flex-col gap-5 px-6 pt-12"
      aria-busy="true"
      aria-label="載入中"
    >
      <div className="mx-auto h-24 w-24 animate-pulse rounded-[1.75rem] bg-orange-100" />
      <div className="mx-auto h-7 w-56 animate-pulse rounded-lg bg-gray-200" />
      <div className="mx-auto h-4 w-64 animate-pulse rounded-lg bg-gray-100" />
      <div className="mx-auto mt-4 h-20 w-full max-w-xs animate-pulse rounded-2xl bg-white/90 shadow-sm" />
      <div className="mx-auto mt-auto mb-10 h-14 w-full animate-pulse rounded-2xl bg-gray-200" />
    </div>
  );
}
