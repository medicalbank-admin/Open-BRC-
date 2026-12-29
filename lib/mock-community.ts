import {
  Advisor,
  Ambassador,
  AmbassadorApplication,
  Member,
  MembershipApplication,
} from './types';

/**
 * Single switch controlling whether sample community entries are loaded.
 * Kept `false` by default so NO fake ambassadors, advisors, or presidents appear
 * in the public UI. Set to `true` only for isolated local testing.
 */
export const ENABLE_SAMPLE_COMMUNITY_DATA = false;

export const INITIAL_MEMBERS: Member[] = [];
export const INITIAL_AMBASSADORS: Ambassador[] = [];
export const INITIAL_ADVISORS: Advisor[] = [];
export const INITIAL_MEMBERSHIP_APPLICATIONS: MembershipApplication[] = [];
export const INITIAL_AMBASSADOR_APPLICATIONS: AmbassadorApplication[] = [];

export const SAMPLE_AMBASSADORS: Ambassador[] = ENABLE_SAMPLE_COMMUNITY_DATA ? [] : [];
export const SAMPLE_ADVISORS: Advisor[] = ENABLE_SAMPLE_COMMUNITY_DATA ? [] : [];
