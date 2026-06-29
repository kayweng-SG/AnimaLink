import { Link } from 'react-router-dom';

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
  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-[#FAFAFA]">
      <header className="flex items-center gap-3 border-b border-gray-100 bg-white px-4 py-3 shadow-sm">
        <Link
          to="/track"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-sm font-bold text-gray-600 hover:bg-gray-200"
          aria-label="返回打卡首頁"
        >
          ←
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="text-sm font-bold text-gray-800">
            {icon} {title}
          </h1>
          {petName && (
            <p className="text-[10px] font-medium text-green-600">● {petName}</p>
          )}
        </div>
      </header>
      <div className="flex-1 p-4">{children}</div>
    </div>
  );
}
