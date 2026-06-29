import { FormEvent, useState } from 'react';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import { getSupabaseClientOrThrow } from '@/lib/supabaseClient';

type AuthPanelProps = {
  onAuthenticated?: (mode: 'login' | 'signup') => void;
};

export default function AuthPanel({ onAuthenticated }: AuthPanelProps) {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [petName, setPetName] = useState('Mega');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const supabase = getSupabaseClientOrThrow();

      if (isLoginMode) {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw signInError;
      } else {
        const { data: authData, error: signUpError } =
          await supabase.auth.signUp({ email, password });
        if (signUpError) throw signUpError;
        if (!authData.user) throw new Error('註冊失敗，請稍後再試');

        const userId = authData.user.id;
        const { error: profileError } = await supabase
          .from('user_profile')
          .insert({ id: userId, email, auth_provider: 'EMAIL' });
        if (profileError) throw profileError;

        const { error: petError } = await supabase
          .from('pet_profile')
          .insert({ user_id: userId, name: petName });
        if (petError) throw petError;
      }

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('登入成功但 Session 尚未就緒，請再試一次');
      }
      onAuthenticated?.(isLoginMode ? 'login' : 'signup');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto mt-4 w-full max-w-xs rounded-2xl border border-orange-100 bg-white p-4 shadow-sm">
      <p className="mb-3 text-center text-xs font-bold text-orange-600">
        {isLoginMode ? '登入以開始測驗' : '註冊並綁定寵物'}
      </p>
      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="電子郵件"
          className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500"
        />
        <input
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="密碼（至少 6 碼）"
          className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500"
        />
        {!isLoginMode && (
          <input
            type="text"
            required
            value={petName}
            onChange={(e) => setPetName(e.target.value)}
            placeholder="寵物名字"
            className="w-full rounded-xl border border-orange-100 bg-orange-50 px-4 py-2.5 text-sm font-medium text-orange-800 outline-none focus:ring-2 focus:ring-orange-500"
          />
        )}
        {error && (
          <p role="alert" className="text-left text-xs text-red-600">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full rounded-xl bg-orange-500 py-3 text-sm font-bold text-white shadow-md transition-all hover:bg-orange-600 active:scale-[0.98] disabled:opacity-50"
        >
          {isLoading ? '處理中…' : isLoginMode ? '登入' : '註冊並綁定'}
        </button>
      </form>
      <button
        type="button"
        onClick={() => {
          setIsLoginMode((v) => !v);
          setError(null);
        }}
        className="mt-3 w-full text-center text-xs font-bold text-orange-600 hover:text-orange-700"
      >
        {isLoginMode ? '新朋友？點此註冊' : '已有帳號？點此登入'}
      </button>
    </div>
  );
}
