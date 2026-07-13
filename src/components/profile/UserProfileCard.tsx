import { FormEvent, useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import CountryRegionFields from '@/components/profile/CountryRegionFields';
import VerifyEmailPanel from '@/components/auth/VerifyEmailPanel';
import TurnstileCaptcha from '@/components/auth/TurnstileCaptcha';
import LoadingScreen from '@/components/ui/LoadingScreen';
import { useAuth } from '@/hooks/useAuth';
import {
  assertAuthRateLimit,
  recordAuthAttempt,
} from '@/lib/auth/clientRateLimit';
import {
  assertCaptchaToken,
  isCaptchaRequired,
} from '@/lib/auth/captcha';
import {
  buildAuthEmailRedirectUrl,
  fetchUserProfileForm,
  resendSignupVerificationEmail,
  updateUserPassword,
  updateUserProfile,
  validatePasswordChangeInput,
  validateUserProfileInput,
  type UserProfileForm,
} from '@/lib/userProfile/userProfileService';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

type UserProfileCardProps = {
  user: User;
};

const EMPTY_PASSWORD_FORM = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

export default function UserProfileCard({ user }: UserProfileCardProps) {
  const { supabase } = useAuth();
  const [form, setForm] = useState<UserProfileForm | null>(null);
  const [passwordForm, setPasswordForm] = useState(EMPTY_PASSWORD_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showPasswordEdit, setShowPasswordEdit] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [resendCaptchaToken, setResendCaptchaToken] = useState<string | null>(null);

  const emailVerified = Boolean(user.email_confirmed_at);

  const resetEditState = useCallback(() => {
    setShowEdit(false);
    setShowPasswordEdit(false);
    setSaveError(null);
    setPasswordError(null);
    setPasswordSuccess(false);
    setPasswordForm(EMPTY_PASSWORD_FORM);
  }, []);

  const resetPasswordEditState = useCallback(() => {
    setShowPasswordEdit(false);
    setPasswordError(null);
    setPasswordForm(EMPTY_PASSWORD_FORM);
  }, []);

  const loadProfile = useCallback(async () => {
    if (!supabase) return;
    setIsLoading(true);
    setLoadError(null);
    setSaveSuccess(false);
    try {
      const data = await fetchUserProfileForm(supabase, user.id);
      setForm(data);
    } catch (error) {
      setForm(null);
      setLoadError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [supabase, user.id]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form || !supabase || !user.email) return;

    setIsSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    const payload = {
      nickname: form.nickname,
      addressCountry: form.addressCountry,
      addressRegion: form.addressRegion,
    };
    const profileValidationError = validateUserProfileInput(payload);
    if (profileValidationError) {
      setSaveError(profileValidationError);
      setIsSaving(false);
      return;
    }

    try {
      const updated = await updateUserProfile(supabase, user.id, payload);
      setForm(updated);
      setSaveSuccess(true);
      setShowEdit(false);
      setShowPasswordEdit(false);
    } catch (error) {
      setSaveError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordSubmit = async () => {
    if (!supabase || !user.email) return;

    setIsSavingPassword(true);
    setPasswordError(null);
    setPasswordSuccess(false);

    const anyFilled =
      passwordForm.currentPassword.trim().length > 0 ||
      passwordForm.newPassword.length > 0 ||
      passwordForm.confirmPassword.length > 0;
    if (!anyFilled) {
      setPasswordError('請填寫密碼欄位');
      setIsSavingPassword(false);
      return;
    }

    const passwordValidationError = validatePasswordChangeInput(passwordForm);
    if (passwordValidationError) {
      setPasswordError(passwordValidationError);
      setIsSavingPassword(false);
      return;
    }

    try {
      await updateUserPassword(supabase, user.email, passwordForm);
      setPasswordForm(EMPTY_PASSWORD_FORM);
      setPasswordSuccess(true);
      setShowPasswordEdit(false);
    } catch (error) {
      setPasswordError(getErrorMessage(error));
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleResendVerification = async () => {
    if (!supabase || !user.email) return;
    setIsResending(true);
    setResendSuccess(false);
    try {
      assertAuthRateLimit('resend_verify', user.email);
      assertCaptchaToken(resendCaptchaToken);
      await resendSignupVerificationEmail(
        supabase,
        user.email,
        buildAuthEmailRedirectUrl('/login'),
        resendCaptchaToken,
      );
      recordAuthAttempt('resend_verify', user.email);
      setResendSuccess(true);
    } catch (error) {
      setSaveError(getErrorMessage(error));
    } finally {
      setIsResending(false);
    }
  };

  if (isLoading && !form) return <LoadingScreen />;

  if (loadError || !form) {
    return (
      <section className="rounded-2xl border border-red-100 bg-red-50/60 p-4 text-center">
        <p role="alert" className="text-sm text-red-600">
          {loadError ?? '無法載入個人檔案'}
        </p>
        <button
          type="button"
          onClick={() => void loadProfile()}
          className="mt-3 text-xs font-bold text-orange-700"
        >
          重新載入
        </button>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-orange-100 bg-white/90 p-4 shadow-sm">
      <div className="mb-4">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-orange-500">
            個人檔案
          </p>
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
              emailVerified
                ? 'bg-green-50 text-green-700'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            {emailVerified ? 'Email 已驗證' : 'Email 未驗證'}
          </span>
        </div>

        {!showEdit && (
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-gray-400">暱稱</p>
              <p className="text-sm font-medium text-gray-800">
                {form.nickname.trim() || '尚未設定'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowEdit(true)}
              className="shrink-0 text-xs font-bold text-orange-600 hover:text-orange-700"
            >
              編輯
            </button>
          </div>
        )}
      </div>

      {!emailVerified && (
        <div className="mb-4">
          <VerifyEmailPanel
            email={form.email}
            title="請完成 Email 驗證"
            description="註冊信箱需完成驗證後，才能使用完整功能。請至信箱點擊驗證連結。"
            onResend={() => void handleResendVerification()}
            isResending={isResending}
          />
          {isCaptchaRequired() && (
            <TurnstileCaptcha
              className="mt-3"
              onTokenChange={setResendCaptchaToken}
            />
          )}
          {resendSuccess && (
            <p role="status" className="mt-2 text-center text-xs text-green-600">
              已重新寄送驗證信
            </p>
          )}
        </div>
      )}

      {showEdit && (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-gray-600">編輯個人檔案</p>
            <button
              type="button"
              onClick={() => {
                resetEditState();
                void loadProfile();
              }}
              className="text-[10px] font-bold text-gray-500 hover:text-gray-700"
            >
              收起
            </button>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-gray-500">
              電子郵件
            </label>
            <input
              type="email"
              readOnly
              value={form.email}
              className="w-full cursor-not-allowed rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-600 outline-none"
              aria-readonly="true"
            />
            <p className="mt-1 text-[10px] text-gray-400">
              登入帳號不可修改
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-gray-500">
              暱稱（選填）
            </label>
            <input
              type="text"
              maxLength={30}
              value={form.nickname}
              onChange={(e) => setForm({ ...form, nickname: e.target.value })}
              placeholder="例如：毛毛爸、阿明"
              className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <CountryRegionFields
            countryCode={form.addressCountry}
            region={form.addressRegion}
            onCountryChange={(addressCountry) =>
              setForm((prev) =>
                prev ? { ...prev, addressCountry } : prev,
              )
            }
            onRegionChange={(addressRegion) =>
              setForm((prev) =>
                prev ? { ...prev, addressRegion } : prev,
              )
            }
            disabled={isSaving}
          />

          <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-3">
            {!showPasswordEdit ? (
              <button
                type="button"
                onClick={() => {
                  setPasswordError(null);
                  setPasswordSuccess(false);
                  setShowPasswordEdit(true);
                }}
                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 text-sm font-bold text-gray-700 transition-all hover:border-orange-200 hover:text-orange-700"
              >
                修改密碼
              </button>
            ) : (
              <div className="space-y-3">
                <div>
                  <p className="text-xs font-bold text-gray-600">修改密碼</p>
                  <p className="mt-0.5 text-[10px] text-gray-400">
                    若不修改密碼，請將以下欄位留空
                  </p>
                </div>
                <div className="space-y-2">
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={passwordForm.currentPassword}
                    onChange={(e) =>
                      setPasswordForm((prev) => ({
                        ...prev,
                        currentPassword: e.target.value,
                      }))
                    }
                    placeholder="目前密碼"
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={passwordForm.newPassword}
                    onChange={(e) =>
                      setPasswordForm((prev) => ({
                        ...prev,
                        newPassword: e.target.value,
                      }))
                    }
                    placeholder="新密碼（至少 6 碼）"
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) =>
                      setPasswordForm((prev) => ({
                        ...prev,
                        confirmPassword: e.target.value,
                      }))
                    }
                    placeholder="確認新密碼"
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>

                {passwordError && (
                  <p role="alert" className="text-xs text-red-600">
                    {passwordError}
                  </p>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={resetPasswordEditState}
                    disabled={isSavingPassword}
                    className="flex-1 rounded-xl border border-gray-200 bg-white py-2.5 text-sm font-bold text-gray-600 disabled:opacity-50"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    disabled={isSavingPassword}
                    onClick={() => void handlePasswordSubmit()}
                    className="flex-1 rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white disabled:opacity-50"
                  >
                    {isSavingPassword ? '儲存中…' : '儲存'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {passwordSuccess && !showPasswordEdit && (
            <p role="status" className="text-xs font-medium text-green-600">
              密碼已更新
            </p>
          )}

          {saveError && (
            <p role="alert" className="text-xs text-red-600">
              {saveError}
            </p>
          )}
          {saveSuccess && (
            <p role="status" className="text-xs font-medium text-green-600">
              個人檔案已儲存
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                resetEditState();
                void loadProfile();
              }}
              className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-bold text-gray-600"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white disabled:opacity-50"
            >
              {isSaving ? '儲存中…' : '儲存'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
