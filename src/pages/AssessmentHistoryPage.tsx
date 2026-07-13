import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AssessmentComparePanel, {
  MAX_COMPARE,
} from '@/components/assessment/AssessmentComparePanel';
import PetMbtiTypeIllustration from '@/components/assessment/PetMbtiTypeIllustration';
import LoadingScreen from '@/components/ui/LoadingScreen';
import PetSelectorCard from '@/components/pets/PetSelectorCarouselCard';
import { useActivePet } from '@/context/ActivePetContext';
import { useAuth } from '@/hooks/useAuth';
import type { AssessmentDetail, AssessmentHistoryItem } from '@/lib/assessment/assessmentHistoryTypes';
import { fetchAssessmentDetailsForCompare } from '@/lib/assessment/fetchAssessmentDetail';
import { fetchAssessmentHistory } from '@/lib/assessment/fetchAssessmentHistory';
import { formatAssessmentDate } from '@/lib/assessment/formatAssessmentDate';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

function HistoryRow({
  item,
  selected,
  onToggleSelect,
  onOpen,
}: {
  item: AssessmentHistoryItem;
  selected: boolean;
  onToggleSelect: () => void;
  onOpen: () => void;
}) {
  return (
    <article className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition-all hover:border-orange-200">
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggleSelect}
          className="mt-1 h-4 w-4 rounded border-gray-300 text-orange-600 focus:ring-orange-500"
          aria-label={`選取 ${formatAssessmentDate(item.completedAt)} 的測驗紀錄`}
        />
        <button
          type="button"
          onClick={onOpen}
          className="min-w-0 flex-1 text-left"
        >
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-bold text-gray-500">
              {formatAssessmentDate(item.completedAt)}
            </p>
          </div>
          <div className="mt-1 flex items-center gap-2">
            {item.mbtiType && (
              <PetMbtiTypeIllustration typeCode={item.mbtiType} size="sm" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-gray-900">
                {item.framework} 行為評估
              </p>
              {item.mbtiType && (
                <span className="mt-1 inline-block rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-700">
                  {item.mbtiType}
                  {item.mbtiTitleZh ? ` · ${item.mbtiTitleZh}` : ''}
                </span>
              )}
            </div>
          </div>
          <p className="mt-1 text-[11px] text-gray-500">
            作答 {item.responseCount} 題
            {item.vitalityIndex != null
              ? ` · 活力指數 ${item.vitalityIndex}/10`
              : ''}
          </p>
          <p className="mt-2 text-[10px] font-bold text-orange-600">
            查看完整紀錄 →
          </p>
        </button>
      </div>
    </article>
  );
}

export default function AssessmentHistoryPage() {
  const navigate = useNavigate();
  const { supabase, user } = useAuth();
  const { activePet, pets, setActivePetId, isLoading: petsLoading } = useActivePet();

  const [items, setItems] = useState<AssessmentHistoryItem[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [compareItems, setCompareItems] = useState<AssessmentDetail[]>([]);
  const [compareLoading, setCompareLoading] = useState(false);

  const loadHistory = useCallback(async () => {
    if (!supabase || !user || !activePet) return;
    setStatus('loading');
    setErrorMessage(null);
    setSelectedIds([]);
    setCompareItems([]);

    try {
      const data = await fetchAssessmentHistory(supabase, activePet.id);
      setItems(data);
      setStatus('ready');
    } catch (error) {
      setStatus('error');
      setErrorMessage(getErrorMessage(error));
    }
  }, [supabase, user, activePet]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_COMPARE) return prev;
      return [...prev, id];
    });
    setCompareItems([]);
  };

  const runCompare = async () => {
    if (!supabase || selectedIds.length < 2) return;
    setCompareLoading(true);
    try {
      const details = await fetchAssessmentDetailsForCompare(
        supabase,
        selectedIds,
      );
      setCompareItems(details);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setCompareLoading(false);
    }
  };

  if (petsLoading || (status === 'loading' && !items.length)) {
    return <LoadingScreen />;
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-6 pt-4">
      <header className="mb-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-500">
          測驗紀錄
        </p>
        <h1 className="text-xl font-black text-gray-900">歷次 PET-MBTI 測驗</h1>
        <p className="mt-1 text-xs text-gray-500">
          每次測驗皆保存作答與結果。可多選最多 {MAX_COMPARE} 筆進行對比。
        </p>
      </header>

      {pets.length > 1 && activePet && (
        <div className="mb-4">
          <PetSelectorCard
            pets={pets}
            activePet={activePet}
            onSelect={setActivePetId}
          />
        </div>
      )}

      <div className="mb-4 flex gap-2">
        <Link
          to="/assessment"
          className="flex-1 rounded-xl bg-gray-900 py-2.5 text-center text-sm font-bold text-white shadow-sm"
        >
          開始新測驗
        </Link>
        {selectedIds.length >= 2 && (
          <button
            type="button"
            onClick={() => void runCompare()}
            disabled={compareLoading}
            className="flex-1 rounded-xl border border-violet-300 bg-violet-50 py-2.5 text-sm font-bold text-violet-800 disabled:opacity-50"
          >
            {compareLoading ? '對比中…' : `對比 (${selectedIds.length})`}
          </button>
        )}
      </div>

      {compareItems.length >= 2 && (
        <AssessmentComparePanel
          items={compareItems}
          onClose={() => setCompareItems([])}
        />
      )}

      {status === 'error' && (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {errorMessage}
          <button
            type="button"
            onClick={() => void loadHistory()}
            className="ml-2 font-bold underline"
          >
            重試
          </button>
        </div>
      )}

      {status === 'ready' && items.length === 0 && (
        <section className="rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center">
          <p className="text-sm font-bold text-gray-700">尚無完成的測驗紀錄</p>
          <p className="mt-2 text-xs text-gray-500">
            完成第一次 C-BARQ 測驗後，結果與作答將自動保存在此。
          </p>
          <Link
            to="/assessment"
            className="mt-4 inline-block rounded-xl bg-orange-500 px-6 py-2.5 text-sm font-bold text-white"
          >
            開始測驗
          </Link>
        </section>
      )}

      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id}>
            <HistoryRow
              item={item}
              selected={selectedIds.includes(item.id)}
              onToggleSelect={() => toggleSelect(item.id)}
              onOpen={() => navigate(`/assessments/${item.id}`)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
