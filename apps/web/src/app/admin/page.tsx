import type { Metadata } from 'next';
import { Admin } from '@/components/admin';
export const metadata: Metadata = { title: 'The maison’s desk', robots: { index: false } };
export default () => <div className="sheet"><div className="wrap pagehead"><h1 className="t1">The maison’s desk</h1></div><Admin /></div>;
