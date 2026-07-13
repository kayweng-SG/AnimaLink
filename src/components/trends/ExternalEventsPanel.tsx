import { useState } from 'react';
import { trackEvent } from '@/lib/analytics';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { deleteExternalEvent } from '@/lib/trends/deleteExternalEvent';
import {
  EXTERNAL_EVENT_TYPE_LABELS,
} from '@/lib/trends/fetchExternalEvents';
import { saveExternalEvent } from '@/lib/trends/saveExternalEvent';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, PetExternalEventRow, PetExternalEventType } from '@/types/database';

const EVENT_TYPES = Object.keys(EXTERNAL_EVENT_TYPE_LABELS) as PetExternalEventType[];

type ExternalEventsPanelProps = {
  supabase: SupabaseClient<Database>;
  petId: string;
  userId: string | undefined;
  events: PetExternalEventRow[];
  onSaved: () => void;
};

export default function ExternalEventsPanel({
  supabase,
  petId,
  userId,
  events,
  onSaved,
}: ExternalEventsPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [eventType, setEventType] = useState<PetExternalEventType>('other');
  const [eventDate, setEventDate] = useState(
    () => new Date().toISOString().slice(0, 10),
  );
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await saveExternalEvent(supabase, {
        petId,
        eventDate,
        eventType,
        note: note.trim() || null,
        createdBy: userId ?? null,
      });
      setNote('');
      setExpanded(false);
      trackEvent(AnalyticsEvents.EXTERNAL_EVENT_SAVED, {
        pet_id: petId,
        event_type: eventType,
      });
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (eventId: string) => {
    setDeletingId(eventId);
    setError(null);
    try {
      await deleteExternalEvent(supabase, eventId);
      setConfirmDeleteId(null);
      trackEvent(AnalyticsEvents.EXTERNAL_EVENT_DELETED, {
        pet_id: petId,
        event_id: eventId,
      });
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="mb-4 rounded-2xl border border-violet-100 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-violet-700">外部事件標註</p>
          <p className="mt-0.5 text-[10px] text-gray-500">
            標記就醫、煙火等事件，與趨勢曲線交叉比對
          </p>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="rounded-full bg-violet-100 px-3 py-1 text-[10px] font-bold text-violet-700"
        >
          {expanded ? '取消' : '+ 新增'}
        </button>
      </div>

      {expanded && (
        <form onSubmit={(e) => void handleSubmit(e)} className="mt-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[10px] text-gray-500">日期</span>
              <input
                type="date"
                value={eventDate}
                onChange={(ev) => setEventDate(ev.target.value)}
                className="mt-0.5 w-full rounded-lg border border-gray-200 px-2 py-1.5 text-xs"
                required
              />
            </label>
            <label className="block">
              <span className="text-[10px] text-gray-500">類型</span>
              <select
                value={eventType}
                onChange={(ev) =>
                  setEventType(ev.target.value as PetExternalEventType)
                }
                className="mt-0.5 w-full rounded-lg border border-gray-200 px-2 py-1.5 text-xs"
              >
                {EVENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {EXTERNAL_EVENT_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="text-[10px] text-gray-500">備註（選填）</span>
            <input
              type="text"
              value={note}
              onChange={(ev) => setNote(ev.target.value)}
              maxLength={120}
              placeholder="例如：傍晚社區煙火"
              className="mt-0.5 w-full rounded-lg border border-gray-200 px-2 py-1.5 text-xs"
            />
          </label>
          {error && (
            <p className="text-[10px] text-red-600" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-violet-600 py-2 text-xs font-bold text-white disabled:opacity-60"
          >
            {saving ? '儲存中…' : '儲存事件'}
          </button>
        </form>
      )}

      {events.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {events.map((event) => (
            <li
              key={event.id}
              className="rounded-lg border border-violet-50 bg-violet-50/40 px-2.5 py-2"
            >
              <div className="flex items-start gap-2">
                <span className="text-[10px] font-bold text-violet-600">
                  {event.event_date}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-gray-800">
                    {EXTERNAL_EVENT_TYPE_LABELS[event.event_type] ?? event.event_type}
                  </p>
                  {event.note && (
                    <p className="text-[10px] text-gray-500">{event.note}</p>
                  )}
                </div>
                {confirmDeleteId === event.id ? (
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      disabled={deletingId === event.id}
                      onClick={() => void handleDelete(event.id)}
                      className="rounded-lg border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700 disabled:opacity-50"
                    >
                      {deletingId === event.id ? '刪除中…' : '確定'}
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === event.id}
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-lg border border-gray-200 px-2 py-0.5 text-[10px] font-bold text-gray-500 disabled:opacity-50"
                    >
                      取消
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(event.id)}
                    className="shrink-0 rounded-lg border border-gray-200 px-2 py-0.5 text-[10px] font-bold text-gray-500"
                  >
                    刪除
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-[10px] text-gray-400">
          此區間尚無外部事件，可標記就醫或環境變化以解讀趨勢波動。
        </p>
      )}
    </section>
  );
}
