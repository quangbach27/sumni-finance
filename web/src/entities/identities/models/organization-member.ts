export type MemberRole = 'office_admin' | 'office_accountant' | 'office_viewer';

export type OrganizationMember = {
  userId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  /** Full name, or the email when the user has no name. */
  displayName: string;
  profilePictureUrl: string | null;
  role: string;
};
