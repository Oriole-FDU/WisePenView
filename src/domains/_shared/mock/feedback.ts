import type { feedbackTypeFields } from '@/domains/_shared/apis/feedbackFlags';
import type { AdminFeedback } from '@/domains/Admin';
import type { FeedbackType } from '@/domains/User';

type FeedbackFlag = (typeof feedbackTypeFields)[FeedbackType];
type MockFeedback = Omit<AdminFeedback, 'types'> & Record<FeedbackFlag, boolean>;

export const mockFeedbacks: MockFeedback[] = [];
