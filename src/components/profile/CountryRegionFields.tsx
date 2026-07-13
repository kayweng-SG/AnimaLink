import { COUNTRY_OPTIONS } from '@/data/countries';

type CountryRegionFieldsProps = {
  countryCode: string;
  region: string;
  onCountryChange: (countryCode: string) => void;
  onRegionChange: (region: string) => void;
  disabled?: boolean;
};

export default function CountryRegionFields({
  countryCode,
  region,
  onCountryChange,
  onRegionChange,
  disabled = false,
}: CountryRegionFieldsProps) {
  return (
    <div className="space-y-3">
      <div>
        <label
          htmlFor="profile-country"
          className="mb-1 block text-xs font-bold text-gray-500"
        >
          國家（選填）
        </label>
        <select
          id="profile-country"
          name="country"
          value={countryCode}
          disabled={disabled}
          onChange={(e) => {
            const next = e.currentTarget.value;
            if (next !== countryCode) onRegionChange('');
            onCountryChange(next);
          }}
          className="w-full appearance-none rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500 disabled:opacity-50"
        >
          <option value="">不填寫</option>
          {COUNTRY_OPTIONS.map((item) => (
            <option key={item.code} value={item.code}>
              {item.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label
          htmlFor="profile-region"
          className="mb-1 block text-xs font-bold text-gray-500"
        >
          地域（選填）
        </label>
        <input
          id="profile-region"
          name="region"
          type="text"
          maxLength={50}
          value={region}
          disabled={disabled || !countryCode}
          onChange={(e) => onRegionChange(e.currentTarget.value)}
          placeholder={
            countryCode ? '例如：California、東京都、台北市' : '請先選擇國家'
          }
          className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500 disabled:opacity-50"
        />
        <p className="mt-1 text-[10px] text-gray-400">
          可填州／省／城市，不需填寫詳細地址
        </p>
      </div>
    </div>
  );
}
