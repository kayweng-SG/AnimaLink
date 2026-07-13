import { FormEvent, useEffect, useState } from 'react';

type RagFeedbackModalProps = {
  open: boolean;
  onClose: () => void;
  onSubmit: (correctionNote: string) => void;
  busy?: boolean;
};

export default function RagFeedbackModal({
  open,
  onClose,
  onSubmit,
  busy = false,
}: RagFeedbackModalProps) {
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open) setNote('');
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(note.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rag-feedback-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
        <h2 id="rag-feedback-title" className="text-sm font-black text-gray-900">
          幫助我們改進回覆
        </h2>
        <p className="mt-1 text-xs text-gray-500">
          請簡述哪裡不準確或缺少什麼，僅用於改善檢索品質，不會覆寫你的寵物紀錄。
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="例如：應提到幼犬需要更多睡眠，而非增加散步強度…"
            rows={4}
            maxLength={500}
            className="w-full resize-none rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-400"
          />
          <p className="text-right text-[10px] text-gray-400">{note.length}/500</p>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="flex-1 rounded-xl border border-gray-200 py-2.5 text-xs font-bold text-gray-600 disabled:opacity-50"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={busy || note.trim().length < 4}
              className="flex-1 rounded-xl bg-gray-900 py-2.5 text-xs font-bold text-white disabled:opacity-50"
            >
              {busy ? '送出中…' : '送出回饋'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
