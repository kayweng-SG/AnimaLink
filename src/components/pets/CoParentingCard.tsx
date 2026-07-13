import { FormEvent, useCallback, useEffect, useState } from 'react';
import InviteMessagePreview from '@/components/pets/InviteMessagePreview';
import { useActivePet } from '@/context/ActivePetContext';
import { useAuth } from '@/hooks/useAuth';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import { composeCaregiverInviteMessage } from '@/lib/pets/composeCaregiverInviteMessage';
import { createCaregiverInviteLink } from '@/lib/pets/createCaregiverInviteLink';
import { fetchPendingCaregiverInvites } from '@/lib/pets/fetchPendingCaregiverInvites';
import { fetchPetCaregivers } from '@/lib/pets/fetchPetCaregivers';
import { formatCaregiverTitleLabel } from '@/lib/pets/formatCaregiverTitle';
import { invitePetCaregiver } from '@/lib/pets/invitePetCaregiver';
import type { PendingCaregiverInvite } from '@/lib/pets/caregiverInviteTypes';
import type { PetCaregiver } from '@/lib/pets/petCaregiverTypes';
import { removePetCaregiver } from '@/lib/pets/removePetCaregiver';
import { revokeCaregiverInvite } from '@/lib/pets/revokeCaregiverInvite';
import { transferPetPrimary } from '@/lib/pets/transferPetPrimary';
import { formatRecordTimeDisplay } from '@/lib/tracking/recordDateTime';
import { copyTextToClipboard } from '@/lib/utils/copyTextToClipboard';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

type CoParentingCardProps = {
  petId: string;
  petName: string;
};

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain || local.length <= 2) return email;
  return `${local.slice(0, 2)}***@${domain}`;
}

export default function CoParentingCard({ petId, petName }: CoParentingCardProps) {
  const { user, supabase } = useAuth();
  const { reload: reloadPets } = useActivePet();
  const [caregivers, setCaregivers] = useState<PetCaregiver[]>([]);
  const [pendingInvites, setPendingInvites] = useState<PendingCaregiverInvite[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteMessage, setInviteMessage] = useState<string | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [inviteExpiresAt, setInviteExpiresAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showEmailInvite, setShowEmailInvite] = useState(false);

  const loadCaregivers = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setError(null);
    try {
      const [rows, invites] = await Promise.all([
        fetchPetCaregivers(supabase, petId),
        fetchPendingCaregiverInvites(supabase, petId),
      ]);
      setCaregivers(rows);
      setPendingInvites(invites);
    } catch (err) {
      setCaregivers([]);
      setPendingInvites([]);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [supabase, petId]);

  useEffect(() => {
    void loadCaregivers();
  }, [loadCaregivers]);

  const currentUser = caregivers.find((c) => c.userId === user?.id);
  const isPrimary = currentUser?.role === 'PRIMARY';

  const handleCreateInviteLink = async () => {
    if (!supabase || !user?.email) return;

    setBusy(true);
    setError(null);
    setSuccess(null);

    try {
      const link = await createCaregiverInviteLink(supabase, petId);
      const message = composeCaregiverInviteMessage({
        petName,
        inviterEmail: user.email,
        inviteUrl: link.inviteUrl,
        expiresAt: link.expiresAt,
      });
      setInviteMessage(message);
      setInviteUrl(link.inviteUrl);
      setInviteExpiresAt(link.expiresAt);
      await copyTextToClipboard(message);
      setSuccess('邀請文案已複製！亦可點擊下方連結或單獨複製');
      trackEvent(AnalyticsEvents.COPARENT_INVITE_LINK_CREATED, { pet_id: petId });
      trackEvent(AnalyticsEvents.COPARENT_INVITE_LINK_COPIED, { pet_id: petId });
      await loadCaregivers();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailInvite = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !inviteEmail.trim()) return;

    setBusy(true);
    setError(null);
    setSuccess(null);

    try {
      const result = await invitePetCaregiver(supabase, petId, inviteEmail);
      setSuccess(result.message);
      setInviteEmail('');
      trackEvent(AnalyticsEvents.COPARENT_INVITED, { pet_id: petId });
      await loadCaregivers();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (caregiver: PetCaregiver) => {
    if (!supabase) return;
    setBusy(true);
    setError(null);
    setSuccess(null);

    try {
      const result = await removePetCaregiver(supabase, petId, caregiver.userId);
      setSuccess(result.message);
      trackEvent(AnalyticsEvents.COPARENT_REMOVED, { pet_id: petId });
      await loadCaregivers();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleTransferPrimary = async (caregiver: PetCaregiver) => {
    if (!supabase) return;
    const confirmed = window.confirm(
      `確定要將「${petName}」的主要飼主權轉移給 ${maskEmail(caregiver.email)}？\n\n轉移後您會變成協同照顧者，對方將可邀請／移除照顧者。`,
    );
    if (!confirmed) return;

    setBusy(true);
    setError(null);
    setSuccess(null);

    try {
      const result = await transferPetPrimary(supabase, petId, caregiver.userId);
      setSuccess(result.message);
      trackEvent(AnalyticsEvents.PET_PRIMARY_TRANSFERRED, {
        pet_id: petId,
        new_primary_user_id: caregiver.userId,
      });
      await Promise.all([loadCaregivers(), reloadPets()]);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeInvite = async (invite: PendingCaregiverInvite) => {
    if (!supabase) return;
    setBusy(true);
    setError(null);
    setSuccess(null);

    try {
      const message = await revokeCaregiverInvite(supabase, invite.id);
      setSuccess(message);
      trackEvent(AnalyticsEvents.COPARENT_INVITE_REVOKED, { pet_id: petId });
      await loadCaregivers();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-4 rounded-2xl border border-gray-200 bg-white/90 p-4 shadow-sm">
      <p className="text-xs font-bold text-gray-500">協同照顧</p>
      <p className="mt-1 text-[10px] text-gray-400">
        產生邀請連結傳給朋友；對方確認邀請、登入驗證後，再確認加入 {petName}
      </p>

      {loading ? (
        <p className="mt-3 text-xs text-gray-400">載入照顧者…</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {caregivers.map((caregiver) => {
            const titleLabel = formatCaregiverTitleLabel(
              petName,
              caregiver.caregiverTitle,
            );
            return (
            <li
              key={caregiver.bindingId}
              className="flex items-center justify-between gap-2 rounded-xl border border-gray-100 bg-gray-50 px-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-gray-800">
                  {caregiver.userId === user?.id ? '你' : maskEmail(caregiver.email)}
                </p>
                <p className="text-[10px] text-gray-500">
                  {caregiver.role === 'PRIMARY' ? '主要飼主' : '協同照顧者'}
                  {titleLabel ? ` · ${titleLabel}` : ''}
                </p>
              </div>
              {isPrimary &&
                caregiver.role !== 'PRIMARY' &&
                caregiver.userId !== user?.id && (
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleTransferPrimary(caregiver)}
                      className="rounded-lg border border-orange-200 bg-orange-50 px-2 py-1 text-[10px] font-bold text-orange-700 disabled:opacity-50"
                    >
                      設為主要
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRemove(caregiver)}
                      className="rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-[10px] font-bold text-red-700 disabled:opacity-50"
                    >
                      移除
                    </button>
                  </div>
                )}
            </li>
            );
          })}
        </ul>
      )}

      {isPrimary && pendingInvites.length > 0 && (
        <div className="mt-3 rounded-xl border border-amber-100 bg-amber-50/50 p-3">
          <p className="text-[10px] font-bold text-amber-800">待接受的邀請連結</p>
          <ul className="mt-2 space-y-2">
            {pendingInvites.map((invite) => (
              <li
                key={invite.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-amber-100 bg-white px-2.5 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-[10px] font-mono text-gray-600">
                    …{invite.inviteToken.slice(-8)}
                  </p>
                  <p className="text-[10px] text-gray-500">
                    {invite.isExpired ? '已過期' : `有效至 ${formatRecordTimeDisplay(invite.expiresAt)}`}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleRevokeInvite(invite)}
                  className="shrink-0 rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-[10px] font-bold text-red-700 disabled:opacity-50"
                >
                  撤銷
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {isPrimary && (
        <div className="mt-3 space-y-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleCreateInviteLink()}
            className="w-full rounded-xl bg-orange-600 py-2.5 text-xs font-bold text-white shadow-sm disabled:opacity-50"
          >
            {busy ? '產生中…' : '產生邀請連結並複製文案'}
          </button>

          {inviteMessage && inviteUrl && inviteExpiresAt && user?.email && (
            <InviteMessagePreview
              petName={petName}
              inviterEmail={user.email}
              inviteUrl={inviteUrl}
              expiresAt={inviteExpiresAt}
              fullMessage={inviteMessage}
              onCopyLink={() => setSuccess('已複製邀請連結')}
              onCopyMessage={() => setSuccess('已複製完整邀請文案')}
            />
          )}

          <button
            type="button"
            onClick={() => setShowEmailInvite((v) => !v)}
            className="text-[10px] font-bold text-gray-500 underline"
          >
            {showEmailInvite ? '收起' : '對方已有帳號？用 email 直接加入'}
          </button>

          {showEmailInvite && (
            <form onSubmit={(e) => void handleEmailInvite(e)} className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="family@example.com"
                  className="min-w-0 flex-1 rounded-xl border border-gray-200 px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-orange-500"
                />
                <button
                  type="submit"
                  disabled={busy || !inviteEmail.trim()}
                  className="shrink-0 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-700 disabled:opacity-50"
                >
                  加入
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {!isPrimary && !loading && (
        <p className="mt-3 text-[10px] text-gray-400">
          僅主要飼主可邀請、移除或轉移主要管理權
        </p>
      )}

      {success && (
        <p role="status" className="mt-2 text-xs text-green-600">
          {success}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {error}
        </p>
      )}
    </section>
  );
}
