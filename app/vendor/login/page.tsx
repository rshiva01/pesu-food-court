import type { Metadata } from 'next';
import StaffLogin from '../../components/staff/StaffLogin';

export const metadata: Metadata = { title: 'Vendor sign in' };

export default function VendorLogin() {
  return <StaffLogin role='vendor' />;
}
