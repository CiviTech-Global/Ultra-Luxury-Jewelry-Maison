import type { Metadata } from 'next';
import { Checkout } from '@/components/checkout';
export const metadata: Metadata = { title: 'Check out', robots: { index: false } };
export default () => <div className="sheet"><div className="wrap pagehead"><h1 className="t1">Check out</h1></div><Checkout /></div>;
