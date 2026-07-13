import { useCallback } from 'react';
import { useActivePet } from '@/context/ActivePetContext';
import { AnalyticsEvents } from '@/lib/analyticsEvents';
import { trackEvent } from '@/lib/analytics';
import TrackPetSwitcher from '@/components/tracking/TrackPetSwitcher';

type TrackPageShellProps = {
  title: string;
  icon: string;
  petName?: string;
  children: React.ReactNode;
};

export default function TrackPageShell({
  title,
  icon,
  petName,
  children,
}: TrackPageShellProps) {
  const { activePets, activePet, setActivePetId } = useActivePet();

  const handleSelectPet = useCallback(
    (petId: string) => {
      if (petId === activePet?.id) return;
      setActivePetId(petId);
      trackEvent(AnalyticsEvents.PET_SWITCHED, {
        pet_id: petId,
        source: 'track_checkin',
      });
    },
    [activePet?.id, setActivePetId],
  );

  const displayName = petName ?? activePet?.name;

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-[#FAFAFA]">
      <header className="flex items-center gap-3 border-b border-gray-100 bg-white px-4 py-3 shadow-sm">
        <div className="min-w-0 flex-1">
          <h1 className="text-sm font-bold text-gray-800">
            {icon} {title}
          </h1>
          {displayName && (
            <p className="text-[10px] font-medium text-green-600">● {displayName}</p>
          )}
        </div>
      </header>

      {activePet && (
        <TrackPetSwitcher
          pets={activePets}
          activePet={activePet}
          onSelect={handleSelectPet}
        />
      )}

      <div className="flex-1 p-4">{children}</div>
    </div>
  );
}
