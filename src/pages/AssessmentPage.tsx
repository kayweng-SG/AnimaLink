import { useNavigate } from 'react-router-dom';
import AssessmentUI from '@/components/AssessmentUI';

export default function AssessmentPage() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <AssessmentUI onExitHome={() => navigate('/', { replace: true })} />
    </div>
  );
}
