import CountryCombobox from '@/components/profile/CountryCombobox';

type CountryRegionFieldsProps = {
  countryCode: string;
  region: string;
  onCountryChange: (countryCode: string) => void;
  onRegionChange: (region: string) => void;
  disabled?: boolean;
  required?: boolean;
};

export default function CountryRegionFields({
  countryCode,
  region,
  onCountryChange,
  onRegionChange,
  disabled = false,
  required = false,
}: CountryRegionFieldsProps) {
  return (
    <div className="space-y-3">
      <div>
        <label
          htmlFor="profile-country"
          className="mb-1 block text-xs font-bold text-gray-500"
        >
          國家{required ? '' : '（選填）'}
          {required && <span className="text-red-500"> *</span>}
        </label>
        <CountryCombobox
          countryCode={countryCode}
          onChange={(next) => {
            if (next !== countryCode) onRegionChange('');
            onCountryChange(next);
          }}
          disabled={disabled}
          required={required}
        />
      </div>
      <div>
        <label
          htmlFor="profile-region"
          className="mb-1 block text-xs font-bold text-gray-500"
        >
          地域{required ? '' : '（選填）'}
          {required && <span className="text-red-500"> *</span>}
        </label>
        <input
          id="profile-region"
          name="region"
          type="text"
          required={required}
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
