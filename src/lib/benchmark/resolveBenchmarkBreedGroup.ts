import { getBreedById, getBreedIdByLabel } from '@/data/breedOptions';

export type BenchmarkBreedGroup = 'small' | 'medium' | 'large' | 'all';

const GROUP_MAP: Record<string, BenchmarkBreedGroup> = {
  小型犬: 'small',
  中型犬: 'medium',
  大型犬: 'large',
  混種: 'all',
  其他: 'all',
};

export const BENCHMARK_BREED_GROUP_LABEL: Record<BenchmarkBreedGroup, string> = {
  small: '小型犬',
  medium: '中型犬',
  large: '大型犬',
  all: '全品種',
};

/**
 * 依品種中文名推斷常模分層（體型組）。
 */
export function resolveBenchmarkBreedGroup(
  breedNameZh: string | null | undefined,
): BenchmarkBreedGroup {
  const label = breedNameZh?.trim();
  if (!label) return 'all';

  const breedId = getBreedIdByLabel(label);
  const breed = breedId ? getBreedById(breedId) : undefined;
  if (breed?.group && GROUP_MAP[breed.group]) {
    return GROUP_MAP[breed.group];
  }

  return 'all';
}
