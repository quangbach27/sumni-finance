import { createFileRoute, redirect } from '@tanstack/react-router';
import { z } from 'zod';

import { safeReturnTo } from '@/app/providers';

const searchSchema = z.object({
  returnTo: z.string().optional().catch(undefined),
});

// Sends the user to the hosted sign-in page, then back to `returnTo` (validated,
// defaults to /ledgers). Signed-in users skip the round-trip.
export const Route = createFileRoute('/login')({
  validateSearch: searchSchema,
  beforeLoad: ({ context, search }) => {
    const returnTo = safeReturnTo(search.returnTo);
    if (context.auth.user) throw redirect({ href: returnTo, replace: true });

    void context.auth.signIn({ state: { returnTo } });
    // Hold the route (pending UI) while the browser leaves for sign-in.
    return new Promise<never>(() => {});
  },
});
