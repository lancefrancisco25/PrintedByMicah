import { ComingSoonShell } from '@/components/ComingSoonShell';

export default function LoginPage() {
  return (
    <ComingSoonShell
      badge="Coming Soon • Phase 3"
      title="Customer & Admin Sign In"
      description="Sign in with your Google account to save your delivery details, manage your custom merch cart, upload payment references, and track every order."
      phaseNote="Supabase Google OAuth & customer profile sync launch in Phase 3."
    />
  );
}
