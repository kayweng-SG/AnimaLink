import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import RagFeedbackModal from '@/components/rag/RagFeedbackModal';
import TriageBanner from '@/components/rag/TriageBanner';
import LoadingScreen from '@/components/ui/LoadingScreen';
import { useActivePet } from '@/context/ActivePetContext';
import { useAuth } from '@/hooks/useAuth';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import { buildAlertChatPrompt } from '@/lib/alerts/describeAlert';
import { fetchAlertById } from '@/lib/alerts/fetchOpenAlerts';
import {
  createRagConversation,
  fetchRagFeedbackByMessageIds,
  fetchRagMessages,
  resumeOrCreateRagConversation,
  sendRagMessage,
  submitRagFeedback,
} from '@/lib/rag/ragChatService';
import {
  isRagRemoteStreamConfigured,
} from '@/lib/rag/streamRagReply';
import { VET_DISCLAIMER_ZH } from '@/lib/rag/ragTypes';
import { parseTriageMessage } from '@/lib/triage/triageBanner';
import { RAG_MAX_USER_MESSAGE_CHARS } from '@shared/ragLimits';
import { getErrorMessage } from '@/lib/utils/getErrorMessage';
import type { RagCitationJson, RagMessageRow } from '@/types/database';

type FeedbackState = Record<
  string,
  { rating: 'up' | 'down'; correctionNote?: string | null }
>;

function CitationSources({
  citations,
  onExpand,
  onOpen,
}: {
  citations: RagCitationJson[];
  onExpand: () => void;
  onOpen: (cite: RagCitationJson, index: number) => void;
}) {
  return (
    <details
      className="mt-2 text-[10px] text-gray-500"
      onToggle={(event) => {
        if (event.currentTarget.open) onExpand();
      }}
    >
      <summary className="cursor-pointer font-bold">
        引用來源 ({citations.length})
      </summary>
      <ul className="mt-1 space-y-1">
        {citations.map((cite, index) => (
          <li key={cite.chunkId ?? `${cite.title}-${index}`}>
            <button
              type="button"
              className="text-left hover:text-orange-600"
              onClick={() => onOpen(cite, index)}
            >
              [{cite.source}] {cite.title}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}

function AssistantMessageBody({ content }: { content: string }) {
  const triage = parseTriageMessage(content);
  const visible = triage
    ? triage.body || (triage.tone === 'red' ? triage.detail : '')
    : content;

  return (
    <>
      {triage ? (
        <div className={visible ? 'mb-2' : undefined}>
          <TriageBanner
            tone={triage.tone}
            badge={triage.badge}
            title={triage.title}
            detail={triage.tone === 'red' ? undefined : triage.detail}
          />
        </div>
      ) : null}
      {visible ? <p className="whitespace-pre-wrap">{visible}</p> : null}
    </>
  );
}

export default function ChatPage() {
  const { user, supabase } = useAuth();
  const { activePet, isLoading: petsLoading } = useActivePet();
  const [searchParams] = useSearchParams();
  const alertId = searchParams.get('alertId');
  const promptParam = searchParams.get('prompt');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversationReady, setConversationReady] = useState(false);
  const [resumedConversation, setResumedConversation] = useState(false);
  const [messages, setMessages] = useState<RagMessageRow[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [streamingContent, setStreamingContent] = useState<string | null>(null);
  const [feedbackByMessage, setFeedbackByMessage] = useState<FeedbackState>({});
  const [feedbackModalMessageId, setFeedbackModalMessageId] = useState<
    string | null
  >(null);
  const [streamSource, setStreamSource] = useState<'remote' | 'local' | null>(
    null,
  );
  const [feedbackBusy, setFeedbackBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadConversationMessages = useCallback(
    async (id: string, userId: string) => {
      if (!supabase) return;
      const rows = await fetchRagMessages(supabase, id);
      setMessages(rows);

      const assistantIds = rows
        .filter((m) => m.role === 'assistant')
        .map((m) => m.id);
      const feedback = await fetchRagFeedbackByMessageIds(
        supabase,
        userId,
        assistantIds,
      );
      setFeedbackByMessage(feedback);
    },
    [supabase],
  );

  const initConversation = useCallback(
    async (forceNew = false) => {
      if (!supabase || !user || !activePet) return;

      setConversationReady(false);
      setError(null);

      try {
        if (forceNew) {
          const id = await createRagConversation(
            supabase,
            activePet.id,
            user.id,
            `${activePet.name} 諮詢`,
          );
          setConversationId(id);
          setResumedConversation(false);
          setMessages([]);
          setFeedbackByMessage({});
          trackEvent(AnalyticsEvents.RAG_CONVERSATION_STARTED, {
            pet_id: activePet.id,
            resumed: false,
          });
        } else {
          const { conversationId: id, resumed } =
            await resumeOrCreateRagConversation(
              supabase,
              activePet.id,
              user.id,
              activePet.name,
            );
          setConversationId(id);
          setResumedConversation(resumed);
          await loadConversationMessages(id, user.id);
          trackEvent(AnalyticsEvents.RAG_CONVERSATION_STARTED, {
            pet_id: activePet.id,
            resumed,
          });
        }
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setConversationReady(true);
      }
    },
    [supabase, user, activePet, loadConversationMessages],
  );

  useEffect(() => {
    void initConversation(false);
  }, [initConversation]);

  useEffect(() => {
    if (!conversationReady || !activePet || !conversationId) return;
    trackEvent(AnalyticsEvents.RAG_CHAT_VIEWED, {
      pet_id: activePet.id,
      conversation_id: conversationId,
    });
  }, [conversationReady, activePet, conversationId]);

  useEffect(() => {
    if (!supabase || !activePet || !alertId || !conversationReady) return;

    void (async () => {
      try {
        const alert = await fetchAlertById(supabase, alertId);
        if (alert?.status === 'open') {
          setInput(buildAlertChatPrompt(alert, activePet.name));
          trackEvent(AnalyticsEvents.ALERT_CHAT_OPENED, {
            pet_id: activePet.id,
            alert_id: alertId,
            metric_key: alert.metric_key,
          });
        }
      } catch {
        // 預填失敗不阻擋對話
      }
    })();
  }, [supabase, activePet, alertId, conversationReady]);

  useEffect(() => {
    if (!conversationReady || !promptParam || alertId) return;
    setInput(promptParam);
  }, [conversationReady, promptParam, alertId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy, streamingContent]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !activePet || !conversationId || !user || !input.trim()) {
      return;
    }

    setBusy(true);
    setError(null);
    setStreamingContent('');

    const userText = input.trim();
    setInput('');

    try {
      const result = await sendRagMessage(supabase, {
        conversationId,
        pet: activePet,
        userMessage: userText,
        onStreamChunk: (partial) => setStreamingContent(partial),
      });

      setStreamSource(result.streamSource);

      await loadConversationMessages(conversationId, user.id);
      setStreamingContent(null);

      const updated = await fetchRagMessages(supabase, conversationId);
      const lastAssistant = [...updated]
        .reverse()
        .find((m) => m.role === 'assistant');

      trackEvent(AnalyticsEvents.RAG_MESSAGE_SENT, {
        pet_id: activePet.id,
        citation_count: lastAssistant?.citations?.length ?? 0,
        streamed: true,
        stream_source: result.streamSource,
        triage_status: result.triageStatus ?? null,
      });
      if (result.triageStatus) {
        trackEvent(AnalyticsEvents.RAG_TRIAGE_EVALUATED, {
          pet_id: activePet.id,
          triage_status: result.triageStatus,
          intercepted: result.triageStatus === 'RED',
        });
      }
      trackEvent(AnalyticsEvents.RAG_STREAM_COMPLETED, {
        pet_id: activePet.id,
        stream_source: result.streamSource,
        remote_configured: isRagRemoteStreamConfigured(),
        cached_tokens: result.cacheMeta?.cachedTokens ?? 0,
        prompt_tokens: result.cacheMeta?.promptTokens ?? 0,
        completion_tokens: result.cacheMeta?.completionTokens ?? 0,
      });
    } catch (err) {
      setError(getErrorMessage(err));
      setStreamingContent(null);
    } finally {
      setBusy(false);
    }
  };

  const submitFeedback = async (
    messageId: string,
    rating: 'up' | 'down',
    correctionNote?: string,
  ) => {
    if (!supabase || !user) return;

    await submitRagFeedback(supabase, {
      messageId,
      userId: user.id,
      rating,
      correctionNote,
    });

    setFeedbackByMessage((prev) => ({
      ...prev,
      [messageId]: {
        rating,
        correctionNote: correctionNote ?? null,
      },
    }));

    const cited = messages.find((row) => row.id === messageId);
    trackEvent(AnalyticsEvents.RAG_FEEDBACK_SUBMITTED, {
      pet_id: activePet?.id ?? null,
      rating,
      has_correction_note: Boolean(correctionNote?.trim()),
      citation_count: cited?.citations?.length ?? 0,
    });
  };

  const handleFeedback = async (messageId: string, rating: 'up' | 'down') => {
    if (rating === 'down') {
      setFeedbackModalMessageId(messageId);
      return;
    }

    try {
      await submitFeedback(messageId, 'up');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleFeedbackModalSubmit = async (correctionNote: string) => {
    if (!feedbackModalMessageId) return;
    setFeedbackBusy(true);
    setError(null);

    try {
      await submitFeedback(feedbackModalMessageId, 'down', correctionNote);
      setFeedbackModalMessageId(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setFeedbackBusy(false);
    }
  };

  if (petsLoading || !conversationReady) return <LoadingScreen />;

  if (!activePet) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-8">
        <p className="text-sm text-gray-500">請先綁定寵物後再使用 AI 諮詢</p>
        <Link to="/profile" className="mt-3 text-sm font-bold text-orange-600">
          前往個人檔案 →
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#FAFAFA]">
      <header className="shrink-0 border-b border-gray-100 bg-white px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-orange-500">
              Pet-to-Human
            </p>
            <h1 className="text-lg font-black text-gray-900">AI 行為諮詢</h1>
            <p className="mt-0.5 text-xs text-gray-500">
              關於 {activePet.name} · 雙軌 RAG（一方數據 + 專業語料）
            </p>
            {isRagRemoteStreamConfigured() ? (
              <p className="mt-1 text-[10px] font-medium text-indigo-600">
                {streamSource === 'remote'
                  ? '本則回覆由 AI 模型即時生成（Prompt Caching 已啟用）'
                  : 'AI 增強模式已啟用（失敗時自動降級本地引擎）'}
              </p>
            ) : (
              <p className="mt-1 text-[10px] text-gray-400">
                本地規則引擎模式（設定 VITE_RAG_SSE_URL 可啟用真實 LLM）
              </p>
            )}
            {resumedConversation && messages.length > 0 && (
              <p className="mt-1 text-[10px] font-medium text-emerald-600">
                已恢復近 7 日內的對話紀錄
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => void initConversation(true)}
            disabled={busy}
            className="shrink-0 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-gray-600 disabled:opacity-50"
          >
            新對話
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <div
          className="mb-4 rounded-xl border border-amber-100 bg-amber-50/80 px-3 py-2 text-[10px] leading-relaxed text-amber-900"
          role="note"
        >
          {VET_DISCLAIMER_ZH}
        </div>

        {messages.length === 0 && !busy && (
          <p className="text-center text-sm text-gray-400">
            試著問：「最近活動量下降怎麼辦？」或「焦慮時可以怎麼安撫？」
          </p>
        )}

        <ul className="space-y-3">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const feedback = feedbackByMessage[msg.id];

            return (
              <li
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-2.5 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-orange-500 text-white'
                      : 'border border-gray-100 bg-white text-gray-800 shadow-sm'
                  }`}
                >
                  {isUser ? (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <AssistantMessageBody content={msg.content} />
                  )}

                  {!isUser && msg.citations && msg.citations.length > 0 && (
                    <CitationSources
                      citations={msg.citations}
                      onExpand={() =>
                        trackEvent(AnalyticsEvents.RAG_CITATIONS_EXPANDED, {
                          pet_id: activePet.id,
                          message_id: msg.id,
                          citation_count: msg.citations.length,
                        })
                      }
                      onOpen={(cite, index) =>
                        trackEvent(AnalyticsEvents.RAG_CITATION_OPENED, {
                          pet_id: activePet.id,
                          message_id: msg.id,
                          citation_index: index,
                          chunk_id: cite.chunkId ?? null,
                          source: cite.source,
                        })
                      }
                    />
                  )}

                  {!isUser && (
                    <div className="mt-2 space-y-2">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => void handleFeedback(msg.id, 'up')}
                          className={`rounded-lg px-2 py-0.5 text-[10px] ${
                            feedback?.rating === 'up'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-gray-50 text-gray-500'
                          }`}
                        >
                          👍 有幫助
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleFeedback(msg.id, 'down')}
                          className={`rounded-lg px-2 py-0.5 text-[10px] ${
                            feedback?.rating === 'down'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-gray-50 text-gray-500'
                          }`}
                        >
                          👎 需改進
                        </button>
                      </div>
                      {feedback?.rating === 'down' &&
                        feedback.correctionNote && (
                          <p className="rounded-lg bg-red-50 px-2 py-1 text-[10px] text-red-800">
                            你的修正：{feedback.correctionNote}
                          </p>
                        )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}

          {streamingContent != null && (
            <li className="flex justify-start">
              <div className="max-w-[85%] rounded-2xl border border-orange-100 bg-white px-3 py-2.5 text-sm leading-relaxed text-gray-800 shadow-sm">
                <AssistantMessageBody content={streamingContent} />
                <p className="mt-1 text-[10px] text-orange-500">撰寫中…</p>
              </div>
            </li>
          )}

          {busy && streamingContent == null && (
            <li className="text-center text-xs text-orange-500">思考中…</li>
          )}
        </ul>
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="shrink-0 border-t border-gray-100 bg-white px-4 py-3"
      >
        {error && (
          <p role="alert" className="mb-2 text-xs text-red-600">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={RAG_MAX_USER_MESSAGE_CHARS}
            placeholder="描述你的問題…"
            disabled={busy || !conversationId}
            className="min-w-0 flex-1 rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-400"
          />
          <button
            type="submit"
            disabled={busy || !conversationId || !input.trim()}
            className="shrink-0 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
          >
            送出
          </button>
        </div>
      </form>

      <RagFeedbackModal
        open={feedbackModalMessageId != null}
        busy={feedbackBusy}
        onClose={() => setFeedbackModalMessageId(null)}
        onSubmit={(note) => void handleFeedbackModalSubmit(note)}
      />
    </div>
  );
}
