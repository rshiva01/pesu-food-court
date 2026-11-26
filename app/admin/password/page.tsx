import type { Metadata } from 'next';
import ChangePassword from '../../components/staff/ChangePassword';

export const metadata: Metadata = { title: 'Set your password' };

export default function AdminPassword() {
  return <ChangePassword role='admin' />;
}
