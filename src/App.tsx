import AssessmentUI from '@/components/AssessmentUI';

export default function App() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-900 p-4 md:p-6">
      <div className="flex h-screen w-full max-w-md flex-col overflow-hidden bg-white md:h-[850px] md:rounded-[2.5rem] md:shadow-2xl">
        <AssessmentUI />
      </div>
    </div>
  );
}
