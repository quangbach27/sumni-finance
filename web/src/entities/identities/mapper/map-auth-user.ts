import type { User } from '@workos-inc/authkit-react';

import type { AuthUser } from '../models/auth';

export function mapAuthUser(user: User): AuthUser {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    profilePictureUrl: user.profilePictureUrl,
  };
}
