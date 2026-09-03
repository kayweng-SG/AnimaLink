import { useEffect } from 'react';
import { bindAnalyticsSink } from '@/lib/analytics';
import { useAuth } from '@/hooks/useAuth';
import { logger } from '@/lib/logger';

/** 將 trackEvent 寫入 analytics_event（一方數據）。未登入時只留本機 logger。 */
export default function AnalyticsBinder() {
  const { user, supabase } = useAuth();

  useEffect(() => {
    if (!supabase || !user) {
      bindAnalyticsSink(null);
      return;
    }

    bindAnalyticsSink((eventName, payload) => {
      const petId = typeof payload.pet_id === 'string' ? payload.pet_id : null;
      void supabase
        .from('analytics_event')
        .insert({
          user_id: user.id,
          pet_id: petId,
          event_name: eventName,
          payload,
        })
        .then(({ error }) => {
          if (error) {
            logger.error('無法寫入行為事件', error, { eventName });
          }
        });
    });

    return () => {
      bindAnalyticsSink(null);
    };
  }, [supabase, user]);

  return null;
}
