import PetsPreviewPage from '@/pages/PetsPreviewPage';
import PageTopBar from '@/components/nav/PageTopBar';

/**
 * 桌面瀏覽器預覽（不包 PhoneFrame / 不顯示 BottomNav）。
 * 用於快速給你看「完整瀏覽器介面」與 UI spacing。
 */
export default function PetsPreviewBrowserPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto w-full max-w-3xl px-2 py-6">
        <PageTopBar className="mb-2 rounded-2xl border border-gray-200 shadow-sm" />
        {/* PetsPreviewPage 內部使用 flex-1，外層保證有足夠高度 */}
        <div className="flex min-h-[70vh] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <PetsPreviewPage />
        </div>
      </div>
    </div>
  );
}

