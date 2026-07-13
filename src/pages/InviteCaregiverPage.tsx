import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import InviteCaregiverAuthPanel, {
  InviteVerifyEmailPanel,
} from '@/components/pets/InviteCaregiverAuthPanel';
import InviteIntroPanel from '@/components/pets/InviteIntroPanel';
import InvitePetConfirmPanel from '@/components/pets/InvitePetConfirmPanel';
import LoadingScreen from '@/components/ui/LoadingScreen';
import PageTopBar from '@/components/nav/PageTopBar';
import PhoneFrame from '@/layouts/PhoneFrame';
import { useAuth } from '@/hooks/useAuth';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import { acceptCaregiverInvite } from '@/lib/pets/acceptCaregiverInvite';
import {
  assertAuthRateLimit,
  recordAuthAttempt,
} from '@/lib/auth/clientRateLimit';
import {
  assertCaptchaToken,
  buildAuthCaptchaOptions,
  isCaptchaRequired,
} from '@/lib/auth/captcha';
import TurnstileCaptcha from '@/components/auth/TurnstileCaptcha';
import type { CaregiverInvitePreview, CaregiverInviteStep } from '@/lib/pets/caregiverInviteTypes';
import {
  getPendingCaregiverInvite,
  storePendingCaregiverInvite,
} from '@/lib/pets/caregiverInviteStorage';
import { fetchCaregiverInvitePreview } from '@/lib/pets/fetchCaregiverInvitePreview';
import { getSupabaseClient, getSupabaseClientOrThrow } from '@/lib/supabaseClient';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

const FLOW_STEPS: { key: CaregiverInviteStep; label: string }[] = [
  { key: 'intro', label: '確認邀請' },
  { key: 'auth', label: '登入' },
  { key: 'verify-email', label: '驗證信箱' },
  { key: 'pet-confirm', label: '寵物確認' },
];

function StepIndicator({ current }: { current: CaregiverInviteStep }) {
  const order: CaregiverInviteStep[] = [
    'intro',
    'auth',
    'verify-email',
    'pet-confirm',
    'done',
  ];
  const currentIdx = order.indexOf(current);

  return (
    <ol className="mb-6 flex flex-wrap items-center justify-center gap-2">
      {FLOW_STEPS.map((step, idx) => {
        const stepIdx = order.indexOf(step.key);
        const active = stepIdx <= currentIdx;
        const isCurrent =
          step.key === current ||
          (current === 'done' && step.key === 'pet-confirm');

        return (
          <li key={step.key} className="flex items-center gap-2">
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold ${
                isCurrent
                  ? 'bg-orange-500 text-white'
                  : active
                    ? 'bg-orange-100 text-orange-700'
                    : 'bg-gray-100 text-gray-400'
              }`}
            >
              {idx + 1}
            </div>
            <span
              className={`text-[10px] font-bold ${
                isCurrent ? 'text-orange-700' : active ? 'text-gray-600' : 'text-gray-400'
              }`}
            >
              {step.label}
            </span>
            {idx < FLOW_STEPS.length - 1 && (
              <span className="text-gray-300" aria-hidden>
                →
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default function InviteCaregiverPage() {
  const { token } = useParams<{ token: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isLoading: authLoading, supabase, signOut } = useAuth();

  const [preview, setPreview] = useState<CaregiverInvitePreview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [step, setStep] = useState<CaregiverInviteStep>('intro');
  const [acceptError, setAcceptError] = useState<string | null>(null);
  const [acceptResult, setAcceptResult] = useState<{ petName: string } | null>(null);
  const [verifyEmail, setVerifyEmail] = useState<string | null>(null);
  const [verifyCaptchaToken, setVerifyCaptchaToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const effectiveToken = token ?? getPendingCaregiverInvite() ?? '';
  const redirectUrl = `${window.location.origin}/invite/${effectiveToken}?step=pet-confirm`;

  useEffect(() => {
    if (effectiveToken) storePendingCaregiverInvite(effectiveToken);
  }, [effectiveToken]);

  useEffect(() => {
    const client = supabase ?? getSupabaseClient();
    if (!client || !effectiveToken) {
      setLoadError('邀請連結無效');
      return;
    }

    let mounted = true;
    void (async () => {
      try {
        const data = await fetchCaregiverInvitePreview(client, effectiveToken);
        if (!mounted) return;
        setPreview(data);
        setLoadError(null);
      } catch (err) {
        if (!mounted) return;
        setPreview(null);
        setLoadError(getErrorMessage(err));
      }
    })();

    return () => {
      mounted = false;
    };
  }, [supabase, effectiveToken]);

  // 信箱驗證完成回來：直接進入寵物確認（仍需手動按鈕加入）
  useEffect(() => {
    if (authLoading || !preview || !user) return;
    if (searchParams.get('step') === 'pet-confirm') {
      setStep('pet-confirm');
      return;
    }
    if (step === 'verify-email') {
      setStep('pet-confirm');
    }
  }, [authLoading, preview, user, searchParams, step]);

  const handleIntroContinue = () => {
    if (user) {
      setStep('pet-confirm');
    } else {
      setStep('auth');
    }
  };

  const runAccept = useCallback(async () => {
    if (!effectiveToken || !user) return;
    const client = supabase ?? getSupabaseClient();
    if (!client) return;

    setBusy(true);
    setAcceptError(null);

    try {
      const result = await acceptCaregiverInvite(client, effectiveToken);
      setAcceptResult({ petName: result.petName });
      setStep('done');
      trackEvent(AnalyticsEvents.COPARENT_INVITE_ACCEPTED, {
        pet_id: result.petId,
      });
      window.setTimeout(() => {
        navigate('/', { replace: true, state: { caregiverWelcome: result.petName } });
      }, 2200);
    } catch (err) {
      setAcceptError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }, [supabase, effectiveToken, user, navigate]);

  const handleResendVerification = async () => {
    if (!verifyEmail) return;
    setBusy(true);
    try {
      assertAuthRateLimit('resend_verify', verifyEmail);
      assertCaptchaToken(verifyCaptchaToken);
      const client = getSupabaseClientOrThrow();
      const { error } = await client.auth.resend({
        type: 'signup',
        email: verifyEmail,
        options: {
          emailRedirectTo: redirectUrl,
          ...buildAuthCaptchaOptions(verifyCaptchaToken),
        },
      });
      if (error) throw error;
      recordAuthAttempt('resend_verify', verifyEmail);
    } catch (err) {
      setAcceptError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSwitchAccount = async () => {
    await signOut();
    setAcceptError(null);
    setStep('auth');
  };

  if (!effectiveToken) {
    return (
      <PhoneFrame>
        <div className="flex h-full flex-1 flex-col overflow-hidden">
          <PageTopBar />
          <div className="flex flex-1 items-center justify-center px-8">
            <p className="text-sm text-red-600">邀請連結無效</p>
          </div>
        </div>
      </PhoneFrame>
    );
  }

  if (authLoading || (!preview && !loadError)) {
    return (
      <PhoneFrame>
        <div className="flex h-full flex-1 flex-col overflow-hidden">
          <PageTopBar />
          <LoadingScreen />
        </div>
      </PhoneFrame>
    );
  }

  if (loadError || !preview) {
    return (
      <PhoneFrame>
        <div className="flex h-full flex-1 flex-col overflow-hidden">
          <PageTopBar />
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <p className="text-4xl" aria-hidden>
              🔗
            </p>
            <p role="alert" className="mt-4 text-sm text-red-600">
              {loadError ?? '邀請連結無效'}
            </p>
            <p className="mt-2 text-xs text-gray-500">請向主要飼主索取新的邀請連結</p>
          </div>
        </div>
      </PhoneFrame>
    );
  }

  return (
    <PhoneFrame>
      <div className="flex h-full flex-1 flex-col overflow-hidden">
        <PageTopBar />
        <div className="flex flex-1 flex-col overflow-y-auto bg-gradient-to-br from-orange-50 via-amber-50/80 to-white px-6 pb-10 pt-6">
        <header className="text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-orange-500">
            協同照顧邀請
          </p>
          <h1 className="mt-2 text-xl font-black text-gray-900">
            一起照顧 {preview.petName}
          </h1>
        </header>

        <div className="mt-6">
          <StepIndicator current={step} />
        </div>

        {step === 'intro' && (
          <InviteIntroPanel preview={preview} onContinue={handleIntroContinue} />
        )}

        {step === 'auth' && !user && (
          <InviteCaregiverAuthPanel
            token={effectiveToken}
            preview={preview}
            onStepChange={(next, meta) => {
              if (meta?.verifyEmail) setVerifyEmail(meta.verifyEmail);
              setStep(next);
            }}
            onAuthReady={() => setStep('pet-confirm')}
          />
        )}

        {step === 'verify-email' && !user && (
          <>
            <InviteVerifyEmailPanel
              email={verifyEmail ?? '你的信箱'}
              isLoading={busy}
              onResend={() => void handleResendVerification()}
            />
            {isCaptchaRequired() && (
              <TurnstileCaptcha
                className="mt-4"
                onTokenChange={setVerifyCaptchaToken}
              />
            )}
          </>
        )}

        {step === 'pet-confirm' && user && (
          <InvitePetConfirmPanel
            preview={preview}
            user={user}
            busy={busy}
            error={acceptError}
            onConfirm={() => void runAccept()}
            onSwitchAccount={() => void handleSwitchAccount()}
          />
        )}

        {step === 'done' && acceptResult && (
          <div className="rounded-2xl border border-green-200 bg-green-50 p-5 text-center shadow-sm">
            <p className="text-2xl" aria-hidden>
              🎉
            </p>
            <p className="mt-2 text-sm font-bold text-green-800">
              已成功加入 {acceptResult.petName} 的照顧團隊！
            </p>
            <p className="mt-2 text-xs text-green-700">即將前往首頁…</p>
          </div>
        )}
        </div>
      </div>
    </PhoneFrame>
  );
}
