import type { PetMbtiTypeCode } from '@/data/petMbtiMatrix';
import { getPetMbtiProfile } from '@/data/petMbtiMatrix';

/** 各類型示意圖輔助說明（無障礙與圖片替代文字） */
export const PET_MBTI_ILLUSTRATION_SCENE_ZH: Record<PetMbtiTypeCode, string> = {
  ESTJ: '警戒守門的護衛犬',
  ISTJ: '穩坐守望的忠誠犬',
  ESFJ: '熱情迎接訪客的公關犬',
  ISFJ: '溫柔依偎的伴侶犬',
  ESTP: '叼球奔馳的運動犬',
  ISTP: '獨自啃咬的酷犬',
  ESFP: '翻滾表演的開心犬',
  ISFP: '慵懶曬太陽的佛系犬',
  ENTJ: '帶隊領跑的領袖犬',
  INTJ: '沉思觀察的策略犬',
  ENTP: '搗蛋開門的發明犬',
  INTP: '盯窗看鳥的思考犬',
  ENFJ: '安慰飼主的治癒犬',
  INFJ: '守在門口等待的依戀犬',
  ENFP: '嗅聞探索的冒險犬',
  INFP: '躲在身後的害羞犬',
};

export function getPetMbtiIllustrationAlt(
  code: string | null | undefined,
): string {
  if (!code) return 'PET-MBTI 狗狗示意圖';
  const profile = getPetMbtiProfile(code);
  const scene =
    PET_MBTI_ILLUSTRATION_SCENE_ZH[code as PetMbtiTypeCode] ?? '個性犬';
  const title = profile?.titleZh ?? code;
  return `PET-MBTI ${code} ${title}：${scene}`;
}

export function isIllustratedPetMbtiType(
  code: string,
): code is PetMbtiTypeCode {
  return code in PET_MBTI_ILLUSTRATION_SCENE_ZH;
}
