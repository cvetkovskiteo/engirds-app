'use client';
import { logoutAction } from '@/app/(cinematic)/actions';
import { Button } from '@/components/ui/Button';

export function SignOutButton({ size = 'sm' }: { size?: 'sm' | 'md' }) {
  return (
    <form action={logoutAction}>
      <Button type="submit" size={size} icon="logout">
        Sign out
      </Button>
    </form>
  );
}
