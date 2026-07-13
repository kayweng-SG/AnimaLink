import { useState } from 'react';
import VerifyEmailPanel from '@/components/auth/VerifyEmailPanel';
import { useAuth } from '@/hooks/useAuth';
import {
  buildAuthEmailRedirectUrl,
  resendSignupVerificationEmail,
} from '@/lib/userProfile/userProfileService';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

type EmailVerificationGateProps = {
  email: string;
};

/** 已登入但 Email 尚未驗證時的全頁提示 */
export default function EmailVerificationGate({ email }: EmailVerificationGateProps) {
  const { supabase, signOut } = useAuth();
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  const handleResend = async () => {
    if (!supabase) return;
    setIsResending(true);
    setError(null);
    setResent(false);
    try {
      await resendSignupVerificationEmail(
        supabase,
        email,
        buildAuthEmailRedirectUrl('/login'),
      );
      setResent(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-10">
      <p className="text-4xl" aria-hidden>
        ✉️
      </p>
      <h1 className="mt-4 text-lg font-black text-gray-900">請先驗證 Email</h1>
      <p className="mt-2 max-w-xs text-center text-sm text-gray-500">
        為保護帳號安全，註冊信箱需完成驗證後才能進入 AnimaLink。
      </p>
      <div className="mt-6 w-full max-w-xs">
        <VerifyEmailPanel
          email={email}
          onResend={() => void handleResend()}
          isResending={isResending}
        />
      </div>
      {resent && (
        <p role="status" className="mt-3 text-xs font-medium text-green-600">
          已重新寄送驗證信
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-xs text-red-600">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={() => void signOut()}
        className="mt-6 text-xs font-bold text-gray-500 hover:text-gray-700"
      >
        改用其他帳號登入
      </button>
    </div>
  );
}
