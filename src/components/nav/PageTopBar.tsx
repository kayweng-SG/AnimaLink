import PageBackButton from '@/components/nav/PageBackButton';

type PageTopBarProps = {
  className?: string;
};

/** AppShell 內全站共用的左上返回列 */
export default function PageTopBar({ className = '' }: PageTopBarProps) {
  return (
    <div
      className={`z-10 flex shrink-0 items-center border-b border-gray-100 bg-white/95 px-3 py-2 backdrop-blur-sm ${className}`}
    >
      <PageBackButton />
    </div>
  );
}
