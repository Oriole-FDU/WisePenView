import type { AdminUser } from '@/domains/Admin';
import type { UserProfileInfo } from '@/domains/User';
export interface UserDetailProps {
  user: AdminUser;
  onClose: () => void;
  onEdit: (profile: UserProfileInfo) => void;
}
