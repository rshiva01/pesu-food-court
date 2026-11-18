import type { Metadata } from 'next';
import StaffLogin from '../../components/staff/StaffLogin';

export const metadata: Metadata = { title: 'Admin sign in' };

export default function AdminLogin() {
  return <StaffLogin role='admin' />;
}
