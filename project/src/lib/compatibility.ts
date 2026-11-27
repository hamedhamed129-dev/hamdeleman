import type { Profile } from './types';

export interface Compatibility {
  percent: number;
  sharedInterests: string[];
}

const INTEREST_WEIGHT = 0.7;
const GOAL_WEIGHT = 0.3;
const SAME_GOAL_SCORE = 1;
const DIFFERENT_GOAL_SCORE = 0.4;

export function getCompatibility(viewer: Profile, other: Profile): Compatibility {
  const viewerInterests = new Set(viewer.interests);
  const sharedInterests = other.interests.filter((interest) => viewerInterests.has(interest));
  const unionSize = new Set([...viewer.interests, ...other.interests]).size;
  const interestScore = unionSize === 0 ? 0 : sharedInterests.length / unionSize;

  const sameGoal = viewer.looking_for !== null && viewer.looking_for === other.looking_for;
  const goalScore = sameGoal ? SAME_GOAL_SCORE : DIFFERENT_GOAL_SCORE;

  const percent = Math.round((INTEREST_WEIGHT * interestScore + GOAL_WEIGHT * goalScore) * 100);
  return { percent, sharedInterests };
}
