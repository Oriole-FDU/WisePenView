import type { AdminUser } from '@/domains/Admin';
import type { UserProfileInfo } from '@/domains/User';
export type EditTarget =
  | { kind: 'create' }
  | { kind: 'account' | 'reset'; user: AdminUser }
  | { kind: 'profile'; user: AdminUser; profile: UserProfileInfo };
export interface UserEditorProps {
  target: EditTarget;
  onClose: () => void;
  onSaved: (createdId?: string) => void;
}
