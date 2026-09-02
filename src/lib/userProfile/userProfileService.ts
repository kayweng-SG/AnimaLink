import type { SupabaseClient } from '@supabase/supabase-js';
import {
  formatCountryRegionLabel,
  isValidCountryCode,
  normalizeStoredCountry,
} from '@/data/countries';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import type { Database, UserProfileRow } from '@/types/database';

export type UserProfileForm = {
  id: string;
  email: string;
  nickname: string;
  addressCountry: string;
  addressRegion: string;
};

export type UserProfileUpdateInput = {
  nickname?: string;
  addressCountry?: string;
  addressRegion?: string;
};

function rowToForm(
  row: Pick<
    UserProfileRow,
    'id' | 'email' | 'nickname' | 'address_city' | 'address_district'
  >,
): UserProfileForm {
  return {
    id: row.id,
    email: row.email,
    nickname: row.nickname?.trim() ?? '',
    addressCountry: normalizeStoredCountry(row.address_city ?? ''),
    addressRegion: row.address_district?.trim() ?? '',
  };
}

export async function fetchUserProfileForm(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<UserProfileForm> {
  try {
    const { data, error } = await supabase
      .from('user_profile')
      .select('id, email, nickname, address_city, address_district')
      .eq('id', userId)
      .maybeSingle();

    if (error) throw error;
    if (!data) throw new Error('找不到個人檔案，請重新登入');
    return rowToForm(data);
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法載入個人檔案'));
  }
}

export type UserProfileValidationOptions = {
  /** 註冊／完整檔案：暱稱、國家、地域皆必填 */
  requireComplete?: boolean;
};

export function validateUserProfileInput(
  input: UserProfileUpdateInput,
  options: UserProfileValidationOptions = {},
): string | null {
  const requireComplete = options.requireComplete === true;
  const nickname =
    input.nickname !== undefined ? input.nickname.trim() : undefined;
  const country =
    input.addressCountry !== undefined
      ? input.addressCountry.trim()
      : undefined;
  const region =
    input.addressRegion !== undefined ? input.addressRegion.trim() : undefined;

  if (nickname !== undefined) {
    if (requireComplete && !nickname) return '請填寫暱稱';
    if (nickname.length > 30) return '暱稱最多 30 字';
  }

  if (requireComplete) {
    if (country !== undefined && !country) return '請選擇國家';
    if (region !== undefined && !region) return '請填寫地域';
  }

  const resolvedCountry = country ?? '';
  const resolvedRegion = region ?? '';

  if (resolvedRegion && !resolvedCountry) return '請先選擇國家';
  if (resolvedCountry && !isValidCountryCode(resolvedCountry)) {
    return '請選擇有效的國家';
  }
  if (resolvedRegion.length > 50) return '地域最多 50 字';

  return null;
}

export async function updateUserProfile(
  supabase: SupabaseClient<Database>,
  userId: string,
  input: UserProfileUpdateInput,
): Promise<UserProfileForm> {
  const validationError = validateUserProfileInput(input);
  if (validationError) throw new Error(validationError);

  const payload: Database['public']['Tables']['user_profile']['Update'] = {};

  if (input.nickname !== undefined) {
    payload.nickname = input.nickname.trim() || null;
  }
  if (input.addressCountry !== undefined) {
    payload.address_city = input.addressCountry.trim() || null;
  }
  if (input.addressRegion !== undefined) {
    payload.address_district = input.addressRegion.trim() || null;
  }

  try {
    const { data, error } = await supabase
      .from('user_profile')
      .update(payload)
      .eq('id', userId)
      .select('id, email, nickname, address_city, address_district')
      .single();

    if (error) throw error;
    if (!data) throw new Error('更新失敗，請稍後再試');
    return rowToForm(data);
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法儲存個人檔案'));
  }
}

export { formatCountryRegionLabel };

export async function resendSignupVerificationEmail(
  supabase: SupabaseClient<Database>,
  email: string,
  redirectTo?: string,
  captchaToken?: string | null,
): Promise<void> {
  try {
    const options: {
      emailRedirectTo: string;
      captchaToken?: string;
    } = {
      emailRedirectTo: redirectTo ?? `${window.location.origin}/login`,
    };
    if (captchaToken?.trim()) {
      options.captchaToken = captchaToken.trim();
    }

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options,
    });
    if (error) throw error;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法寄送驗證信，請稍後再試'));
  }
}

export async function requestPasswordResetEmail(
  supabase: SupabaseClient<Database>,
  email: string,
  redirectTo?: string,
  captchaToken?: string | null,
): Promise<void> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) throw new Error('請輸入電子郵件');

  try {
    const options: {
      redirectTo: string;
      captchaToken?: string;
    } = {
      redirectTo: redirectTo ?? `${window.location.origin}/reset-password`,
    };
    if (captchaToken?.trim()) {
      options.captchaToken = captchaToken.trim();
    }

    const { error } = await supabase.auth.resetPasswordForEmail(
      normalized,
      options,
    );
    if (error) throw error;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法寄送重設密碼信，請稍後再試'));
  }
}

export function validatePasswordResetInput(input: {
  newPassword: string;
  confirmPassword: string;
}): string | null {
  if (input.newPassword.length < 6) return '新密碼至少 6 碼';
  if (input.newPassword !== input.confirmPassword) {
    return '兩次輸入的新密碼不一致';
  }
  return null;
}

export async function completePasswordReset(
  supabase: SupabaseClient<Database>,
  newPassword: string,
  confirmPassword: string,
): Promise<void> {
  const validationError = validatePasswordResetInput({
    newPassword,
    confirmPassword,
  });
  if (validationError) throw new Error(validationError);

  try {
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    if (error) throw error;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法更新密碼，請稍後再試'));
  }
}

export function buildAuthEmailRedirectUrl(path = '/login'): string {
  return `${window.location.origin}${path}`;
}

export type PasswordChangeInput = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export function validatePasswordChangeInput(
  input: PasswordChangeInput,
): string | null {
  const current = input.currentPassword.trim();
  const next = input.newPassword;
  const confirm = input.confirmPassword;

  const anyFilled = current.length > 0 || next.length > 0 || confirm.length > 0;
  if (!anyFilled) return null;

  if (!current) return '請輸入目前密碼';
  if (next.length < 6) return '新密碼至少 6 碼';
  if (next !== confirm) return '兩次輸入的新密碼不一致';
  if (current === next) return '新密碼不可與目前密碼相同';

  return null;
}

export async function updateUserPassword(
  supabase: SupabaseClient<Database>,
  email: string,
  input: PasswordChangeInput,
): Promise<void> {
  const validationError = validatePasswordChangeInput(input);
  if (validationError) throw new Error(validationError);

  const anyFilled =
    input.currentPassword.trim().length > 0 ||
    input.newPassword.length > 0 ||
    input.confirmPassword.length > 0;
  if (!anyFilled) return;

  try {
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password: input.currentPassword,
    });
    if (signInError) {
      throw new Error('目前密碼不正確，請再試一次');
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: input.newPassword,
    });
    if (updateError) throw updateError;
  } catch (error) {
    throw new Error(getErrorMessage(error, '無法更新密碼，請稍後再試'));
  }
}
