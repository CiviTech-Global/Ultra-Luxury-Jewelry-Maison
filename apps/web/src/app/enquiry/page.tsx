import type { Metadata } from 'next';
import { Follow } from '@/components/enquiry';
export const metadata: Metadata = { title: 'Your enquiry', robots: { index: false } };
export default () => <div className="sheet"><Follow /></div>;
