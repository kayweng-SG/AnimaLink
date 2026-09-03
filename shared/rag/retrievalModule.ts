/**
 * 語料模組路由（移植自 scripts/06_rag_query.py 的 retrieval_module_for）。
 * A 急症、B 行為／性格、C 育養；預設 A。
 */

export type KnowledgeModule = 'A' | 'B' | 'C';

const MODULE_B_RE =
  /C-?BARQ|MCPQ(?:-?R)?|性格|气质|氣質|行为问卷|行為問卷|temperament|personality|subscale|AKC|breed\s*profile/i;

const MODULE_C_RE =
  /AAHA|PetTalk|life\s*stage|生命阶段|生命階段|育养|育養|(比熊|貴賓|贵宾|柴犬|柯基|拉布拉多).*(照顾|照顧|泪痕|淚痕|皮肤敏感|皮膚敏感)|(照顾|照顧).*(比熊|貴賓|贵宾|柴犬|柯基|拉布拉多)/i;

export function retrievalModuleFor(text: string): KnowledgeModule {
  const blob = text ?? '';
  if (MODULE_B_RE.test(blob)) return 'B';
  if (MODULE_C_RE.test(blob)) return 'C';
  return 'A';
}
