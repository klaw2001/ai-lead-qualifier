import { LeadData } from '@/types';

/**
 * Calculate a lead score (0–100) based on quality signals.
 *
 * Breakdown:
 * - Email validity    : 20 pts
 * - Budget tier       : 30 pts
 * - Timeline urgency  : 25 pts
 * - Field completeness: 25 pts
 */
export function calculateLeadScore(leadData: Partial<LeadData>): number {
  let score = 0;

  // Email validity (20 points)
  if (leadData.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(leadData.email)) {
    score += 20;
  }

  // Budget tier (30 points)
  const budget = leadData.budget_range?.toLowerCase() ?? '';
  if (budget.includes('10k+') || budget.includes('10000') || budget.includes('10k')) {
    score += 30;
  } else if (budget.includes('5k') || budget.includes('5000')) {
    score += 20;
  } else if (budget.includes('2k') || budget.includes('2000')) {
    score += 10;
  }

  // Timeline urgency (25 points)
  const timeline = leadData.timeline?.toLowerCase() ?? '';
  if (timeline.includes('asap') || timeline.includes('urgent') || timeline.includes('immediately')) {
    score += 25;
  } else if (
    timeline.includes('week') ||
    timeline.includes('month') ||
    timeline.includes('soon')
  ) {
    score += 15;
  }

  // Completeness (25 points) — proportional to filled fields
  const fields: (keyof LeadData)[] = [
    'name',
    'email',
    'project_description',
    'budget_range',
    'timeline',
  ];
  const filledCount = fields.filter((f) => leadData[f] && leadData[f] !== '').length;
  score += (filledCount / fields.length) * 25;

  return Math.min(Math.round(score), 100);
}

/**
 * Parse the QUALIFICATION_COMPLETE marker from AI response.
 * Returns the extracted LeadData or null if marker not found.
 */
export function parseQualificationData(content: string): LeadData | null {
  const markerIndex = content.indexOf('QUALIFICATION_COMPLETE');
  if (markerIndex === -1) return null;

  // Find the JSON object that follows the marker
  const afterMarker = content.slice(markerIndex + 'QUALIFICATION_COMPLETE'.length).trim();

  // Extract first JSON object in the remaining text
  const jsonStart = afterMarker.indexOf('{');
  if (jsonStart === -1) return null;

  // Find matching closing brace
  let depth = 0;
  let jsonEnd = -1;
  for (let i = jsonStart; i < afterMarker.length; i++) {
    if (afterMarker[i] === '{') depth++;
    else if (afterMarker[i] === '}') {
      depth--;
      if (depth === 0) {
        jsonEnd = i;
        break;
      }
    }
  }

  if (jsonEnd === -1) return null;

  try {
    const parsed = JSON.parse(afterMarker.slice(jsonStart, jsonEnd + 1)) as LeadData;
    return parsed;
  } catch {
    return null;
  }
}
