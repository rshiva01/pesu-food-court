import type { Metadata } from 'next';
import ChangePassword from '../../components/staff/ChangePassword';

export const metadata: Metadata = { title: 'Set your password' };

export default function VendorPassword() {
  return <ChangePassword role='vendor' />;
}
