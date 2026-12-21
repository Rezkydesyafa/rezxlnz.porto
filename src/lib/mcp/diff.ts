import { canonicalJson, sha256Hex } from './canonical.ts';

export type ProposalEntityType = 'writing' | 'project';
export type ProposalOperation = 'create' | 'update';

export interface PreviewHashInput {
  entity_type: ProposalEntityType;
  entity_id: string | null;
  operation: ProposalOperation;
  base_version: number | null;
  proposed_payload: Record<string, unknown>;
}

export function computePreviewHash(input: PreviewHashInput): string {
  return sha256Hex(canonicalJson(input));
}

export function computeRequestHash(payload: unknown): string {
  return sha256Hex(canonicalJson(payload));
}

export interface FieldDiffEntry {
  field: string;
  before: unknown;
  after: unknown;
  kind: 'added' | 'changed' | 'removed';
}

export function computeFieldDiff(
  before: Record<string, unknown> | null,
  after: Record<string, unknown>,
  fields: readonly string[],
): FieldDiffEntry[] {
  const diffs: FieldDiffEntry[] = [];

  for (const field of fields) {
    const prev = before ? before[field] : undefined;
    const next = after[field];
    const prevNorm = prev === undefined ? null : prev;
    const nextNorm = next === undefined ? null : next;

    if (canonicalJson(prevNorm) === canonicalJson(nextNorm)) continue;

    let kind: FieldDiffEntry['kind'] = 'changed';
    if (!before || prevNorm === null) kind = 'added';
    else if (nextNorm === null) kind = 'removed';

    diffs.push({
      field,
      before: prevNorm,
      after: nextNorm,
      kind,
    });
  }

  return diffs;
}

export function summarizeDiff(
  operation: ProposalOperation,
  entityType: ProposalEntityType,
  title: string,
  diffs: FieldDiffEntry[],
): string {
  if (operation === 'create') {
    return `Create ${entityType} draft: ${title}`.slice(0, 240);
  }
  if (diffs.length === 0) {
    return `No field changes detected for ${entityType}: ${title}`.slice(0, 240);
  }
  const names = diffs.map((d) => d.field).join(', ');
  return `Update ${entityType} (${names})`.slice(0, 240);
}

/**
 * Produces a bounded line-by-line unified diff snippet for Markdown preview.
 */
export function computeLineDiff(beforeText: string | null | undefined, afterText: string | null | undefined, maxLines = 160): string[] {
  const a = (beforeText ?? '').split(/\r?\n/);
  const b = (afterText ?? '').split(/\r?\n/);
  const out: string[] = [];

  const maxLen = Math.max(a.length, b.length);
  for (let i = 0; i < maxLen && out.length < maxLines; i += 1) {
    const left = a[i];
    const right = b[i];
    if (left === right) {
      if (left !== undefined) out.push(`  ${left}`);
    } else {
      if (left !== undefined) out.push(`- ${left}`);
      if (right !== undefined && out.length < maxLines) out.push(`+ ${right}`);
    }
  }
  if (maxLen > maxLines) {
    out.push('... (diff truncated)');
  }
  return out;
}
