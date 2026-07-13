import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PersonalityRadarChart from '@/components/charts/PersonalityRadarChart';
import PetMbtiTypeIllustration from '@/components/assessment/PetMbtiTypeIllustration';
import LoadingScreen from '@/components/ui/LoadingScreen';
import { useAuth } from '@/hooks/useAuth';
import { useActivePet } from '@/context/ActivePetContext';
import type { AssessmentDetail } from '@/lib/assessment/assessmentHistoryTypes';
import { fetchAssessmentDetail } from '@/lib/assessment/fetchAssessmentDetail';
import { formatAssessmentDate } from '@/lib/assessment/formatAssessmentDate';
import { composeCBarqReportSummary } from '@/lib/assessment/composeCBarqReportSummary';
import { composePetMbtiNarrative } from '@/lib/assessment/composePetMbtiNarrative';
import { derivePetMbtiFromCBarq } from '@/lib/assessment/derivePetMbtiType';
import { getPetMbtiProfile } from '@/data/petMbtiMatrix';
import { normalizeCBarqDimensions } from '@/lib/cBarqScoring';
import {
  C_BARQ_DIMENSION_LABEL_ZH,
  C_BARQ_GROUP_LABEL_ZH,
  type CBarqDimensionGroup,
  type CBarqDimensionKey,
} from '@/data/cBarqDimensions';
import { classifyCBarqScore, C_BARQ_SEVERITY_BAND_ZH } from '@/lib/mapCBarqToRadar';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';

export default function AssessmentDetailPage() {
  const { assessmentId } = useParams<{ assessmentId: string }>();
  const navigate = useNavigate();
  const { supabase } = useAuth();
  const { activePet } = useActivePet();

  const [detail, setDetail] = useState<AssessmentDetail | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const petName = activePet?.name ?? '您的寵物';

  const loadDetail = useCallback(async () => {
    if (!supabase || !assessmentId) return;
    setStatus('loading');
    setErrorMessage(null);

    try {
      const data = await fetchAssessmentDetail(supabase, assessmentId);
      if (!data) {
        setStatus('error');
        setErrorMessage('找不到此測驗紀錄');
        return;
      }
      setDetail(data);
      setStatus('ready');
    } catch (error) {
      setStatus('error');
      setErrorMessage(getErrorMessage(error));
    }
  }, [supabase, assessmentId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const narratives = useMemo(() => {
    if (!detail?.assessmentResult) return null;
    const dimensions = normalizeCBarqDimensions(detail.assessmentResult.dimensions);
    const derivation = derivePetMbtiFromCBarq(dimensions);
    const cBarqSummary = composeCBarqReportSummary(petName, dimensions);
    const mbtiNarrative = composePetMbtiNarrative(
      petName,
      derivation,
      dimensions,
      detail.radar,
    );
    return { dimensions, derivation, cBarqSummary, mbtiNarrative };
  }, [detail, petName]);

  if (status === 'loading') {
    return <LoadingScreen />;
  }

  if (status === 'error' || !detail) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <p className="text-sm text-amber-800">{errorMessage ?? '無法載入'}</p>
        <button
          type="button"
          onClick={() => navigate('/assessments')}
          className="mt-4 rounded-xl bg-gray-900 px-6 py-2.5 text-sm font-bold text-white"
        >
          返回測驗列表
        </button>
      </div>
    );
  }

  const profile = getPetMbtiProfile(detail.mbtiType);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-8 pt-4">
      <header className="mb-4">
        <p className="text-[11px] font-bold text-gray-400">測驗日期</p>
        <h1 className="text-lg font-black text-gray-900">
          {formatAssessmentDate(detail.completedAt)}
        </h1>
        {detail.mbtiType && (
          <div className="mt-2 flex items-center gap-3">
            <PetMbtiTypeIllustration typeCode={detail.mbtiType} size="md" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-orange-700">
                PET-MBTI {detail.mbtiType}
                {profile ? ` · ${profile.titleZh}` : ''}
              </p>
              {profile && (
                <p className="mt-1 text-xs italic leading-relaxed text-gray-600">
                  「{profile.socialVoiceZh}」
                </p>
              )}
            </div>
          </div>
        )}
        {profile && (
          <>
            <p className="mt-2 text-xs leading-relaxed text-gray-600">
              {profile.behavioralTraitsZh}
            </p>
            {narratives?.mbtiNarrative && (
              <>
                <p className="mt-3 text-xs font-bold leading-relaxed text-gray-800">
                  {narratives.mbtiNarrative.matrixSummary}
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {narratives.mbtiNarrative.traitKeywords.map((keyword) => (
                    <span
                      key={keyword}
                      className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-medium text-orange-800"
                    >
                      {keyword}
                    </span>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </header>

      {narratives?.mbtiNarrative && (
        <section className="mb-4 space-y-3 rounded-2xl border border-orange-100 bg-gradient-to-br from-orange-50 to-white p-4 shadow-sm">
          <div>
            <p className="text-xs font-bold text-orange-700">四軸人格輪廓</p>
            <ul className="mt-2 space-y-2">
              {narratives.mbtiNarrative.axisInsights.map((axis) => (
                <li
                  key={axis.axis}
                  className="rounded-xl border border-orange-50 bg-white/80 px-3 py-2"
                >
                  <div className="flex justify-between text-[11px]">
                    <span className="font-bold text-gray-800">
                      {axis.dimensionTitle} · {axis.poleLabel}
                    </span>
                    <span className="text-gray-600">{axis.score}/10</span>
                  </div>
                  <p className="mt-1 text-[10px] leading-relaxed text-gray-500">
                    {axis.poleTraits.join(' · ')}
                  </p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-bold text-orange-700">特質深度解析</p>
            <p className="mt-1.5 text-xs leading-relaxed text-gray-600">
              {narratives.mbtiNarrative.personalityParagraph}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-orange-700">日常行為表現</p>
            <p className="mt-1.5 text-xs leading-relaxed text-gray-600">
              {narratives.mbtiNarrative.behaviorParagraph}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-orange-700">社交互動模式</p>
            <p className="mt-1.5 text-xs leading-relaxed text-gray-600">
              {narratives.mbtiNarrative.socialParagraph}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-orange-700">照護建議</p>
            <p className="mt-1.5 text-xs leading-relaxed text-gray-600">
              {narratives.mbtiNarrative.careParagraph}
            </p>
          </div>
        </section>
      )}

      {narratives?.cBarqSummary && (
        <section className="mb-4 rounded-2xl border border-amber-100 bg-white p-4 shadow-sm">
          <p className="text-xs font-bold text-gray-800">
            {narratives.cBarqSummary.headline}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-gray-600">
            {narratives.cBarqSummary.traitNarrative}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-gray-600">
            {narratives.cBarqSummary.behaviorNarrative}
          </p>
        </section>
      )}

      {detail.radar && (
        <section className="mb-4 rounded-2xl border border-orange-100 bg-white p-4 shadow-sm">
          <p className="mb-2 text-center text-xs font-bold text-orange-700">
            行為雷達圖
          </p>
          <PersonalityRadarChart dimensions={detail.radar} height={220} />
        </section>
      )}

      {narratives?.dimensions &&
        (['aggression', 'fear', 'temperament'] as CBarqDimensionGroup[]).map(
          (group) => (
            <section
              key={group}
              className="mb-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"
            >
              <p className="mb-2 text-xs font-bold text-gray-700">
                {C_BARQ_GROUP_LABEL_ZH[group]} · 特質與行為
              </p>
              <ul className="space-y-3 text-[11px]">
                {(Object.keys(C_BARQ_DIMENSION_LABEL_ZH) as CBarqDimensionKey[])
                  .filter((key) => {
                    const meta = narratives.cBarqSummary.insights.find(
                      (i) => i.key === key,
                    );
                    return meta?.group === group;
                  })
                  .map((key) => {
                    const insight = narratives.cBarqSummary.insights.find(
                      (i) => i.key === key,
                    )!;
                    const score = narratives.dimensions[key];
                    return (
                      <li
                        key={key}
                        className="rounded-xl border border-gray-50 bg-gray-50/80 px-3 py-2.5"
                      >
                        <div className="flex justify-between gap-2">
                          <span className="font-bold text-gray-800">
                            {C_BARQ_DIMENSION_LABEL_ZH[key]}
                          </span>
                          <span className="shrink-0 font-bold text-gray-900">
                            {score}/10
                          </span>
                        </div>
                        <p className="mt-1 text-gray-400">
                          {C_BARQ_SEVERITY_BAND_ZH[classifyCBarqScore(score)]}
                        </p>
                        <p className="mt-1 leading-relaxed text-gray-500">
                          {insight.traitDescription}
                        </p>
                        <p className="mt-1 leading-relaxed text-gray-700">
                          {insight.behaviorDescription}
                        </p>
                      </li>
                    );
                  })}
              </ul>
            </section>
          ),
        )}

      <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
        <p className="mb-3 text-xs font-bold text-gray-700">
          作答內容（{detail.responses.length} 題）
        </p>
        {detail.responses.length === 0 ? (
          <p className="text-xs text-gray-400">此紀錄無逐題作答資料</p>
        ) : (
          <ul className="space-y-3">
            {detail.responses.map((response, index) => (
              <li
                key={`${response.questionId}-${index}`}
                className="rounded-xl border border-gray-50 bg-gray-50/80 px-3 py-2.5"
              >
                <p className="text-[11px] font-bold text-gray-800">
                  {response.questionText}
                </p>
                <p className="mt-1 text-xs text-orange-700">
                  {response.answerLabel}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Link
        to="/assessment"
        className="mt-6 block rounded-xl border border-orange-200 py-3 text-center text-sm font-bold text-orange-700"
      >
        重新測驗
      </Link>
    </div>
  );
}
