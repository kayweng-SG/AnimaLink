import { describe, expect, it } from 'vitest';
import {
  formatCountryRegionLabel,
  isValidCountryCode,
  normalizeStoredCountry,
  searchCountries,
} from '@/data/countries';
import {
  validatePasswordChangeInput,
  validateUserProfileInput,
} from '@/lib/userProfile/userProfileService';

describe('validateUserProfileInput', () => {
  it('允許空白暱稱與地址（非完整必填模式）', () => {
    expect(
      validateUserProfileInput({
        nickname: '',
        addressCountry: '',
        addressRegion: '',
      }),
    ).toBeNull();
  });

  it('完整必填模式下拒絕空白暱稱／國家／地域', () => {
    expect(
      validateUserProfileInput(
        { nickname: '', addressCountry: 'TW', addressRegion: '台北市' },
        { requireComplete: true },
      ),
    ).toBe('請填寫暱稱');
    expect(
      validateUserProfileInput(
        { nickname: '阿明', addressCountry: '', addressRegion: '台北市' },
        { requireComplete: true },
      ),
    ).toBe('請選擇國家');
    expect(
      validateUserProfileInput(
        { nickname: '阿明', addressCountry: 'TW', addressRegion: '' },
        { requireComplete: true },
      ),
    ).toBe('請填寫地域');
  });

  it('拒絕過長暱稱', () => {
    expect(
      validateUserProfileInput({
        nickname: 'a'.repeat(31),
      }),
    ).toBe('暱稱最多 30 字');
  });

  it('有地域時必須先選國家', () => {
    expect(
      validateUserProfileInput({
        addressCountry: '',
        addressRegion: 'California',
      }),
    ).toBe('請先選擇國家');
  });

  it('驗證國家代碼與地域長度', () => {
    expect(isValidCountryCode('US')).toBe(true);
    expect(
      validateUserProfileInput({
        addressCountry: 'US',
        addressRegion: 'California',
      }),
    ).toBeNull();
    expect(
      validateUserProfileInput({
        addressCountry: 'XX',
        addressRegion: 'Test',
      }),
    ).toBe('請選擇有效的國家');
  });
});

describe('searchCountries', () => {
  it('matches partial Chinese label', () => {
    const results = searchCountries('台');
    expect(results.some((item) => item.code === 'TW')).toBe(true);
  });

  it('matches country code', () => {
    const results = searchCountries('jp');
    expect(results[0]?.code).toBe('JP');
  });
});

describe('normalizeStoredCountry', () => {
  it('將舊版台灣縣市轉為 TW', () => {
    expect(normalizeStoredCountry('台北市')).toBe('TW');
  });

  it('保留有效國家代碼', () => {
    expect(normalizeStoredCountry('JP')).toBe('JP');
  });
});

describe('formatCountryRegionLabel', () => {
  it('格式化國家與地域', () => {
    expect(formatCountryRegionLabel('US', 'California')).toBe(
      '美國 · California',
    );
    expect(formatCountryRegionLabel('TW', '')).toBe('台灣');
  });
});

describe('validatePasswordChangeInput', () => {
  it('全部留空時不強制修改密碼', () => {
    expect(
      validatePasswordChangeInput({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      }),
    ).toBeNull();
  });

  it('修改密碼時驗證欄位', () => {
    expect(
      validatePasswordChangeInput({
        currentPassword: '',
        newPassword: 'abcdef',
        confirmPassword: 'abcdef',
      }),
    ).toBe('請輸入目前密碼');
    expect(
      validatePasswordChangeInput({
        currentPassword: 'oldpass',
        newPassword: 'short',
        confirmPassword: 'short',
      }),
    ).toBe('新密碼至少 6 碼');
    expect(
      validatePasswordChangeInput({
        currentPassword: 'oldpass',
        newPassword: 'newpass1',
        confirmPassword: 'newpass2',
      }),
    ).toBe('兩次輸入的新密碼不一致');
  });
});
