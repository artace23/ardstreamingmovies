import type { Metadata } from 'next';
import AccountView from '@/components/AccountView';

export const metadata: Metadata = { title: 'Account – ArdStreaming' };

export default function AccountPage() {
  return <AccountView />;
}
