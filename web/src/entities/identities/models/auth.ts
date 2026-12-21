export type AuthUser = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  profilePictureUrl: string | null;
};

export type SignInOptions = {
  /** Round-tripped through the sign-in redirect. Plaintext in the URL: validate before use. */
  state?: { returnTo?: string };
};

export type SignOutOptions = {
  returnTo?: string;
};

export type Auth = {
  isLoading: boolean;
  user: AuthUser | null;
  organizationId: string | null;
  role: string | null;
  permissions: string[];
  signIn: (options?: SignInOptions) => Promise<void>;
  signOut: (options?: SignOutOptions) => void;
  getAccessToken: () => Promise<string>;
  /** Switches the session to another organization the user belongs to. */
  switchOrganization: (organizationId: string) => Promise<void>;
};
