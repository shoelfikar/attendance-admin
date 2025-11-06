'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { hasValidAuth } from '@/lib/utils/tokenUtils';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // Check authentication on mount
    if (typeof window !== 'undefined') {
      console.log('[Root] Checking authentication...');

      if (hasValidAuth()) {
        console.log('[Root] Valid auth found - redirecting to dashboard');
        router.replace('/dashboard');
      } else {
        console.log('[Root] No valid auth - redirecting to login');
        router.replace('/login');
      }
    }
  }, [router]);

  // Show loading screen while checking
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading...</p>
      </div>
    </div>
  );
}
