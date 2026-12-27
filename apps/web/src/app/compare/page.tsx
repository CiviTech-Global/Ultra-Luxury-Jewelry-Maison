import type { Metadata } from 'next';
import { Compare } from '@/components/lists';
export const metadata: Metadata = { title: 'Compare', robots: { index: false } };
export default () => <div className="sheet"><div className="wrap pagehead"><h1 className="t1">Compare</h1></div><Compare /></div>;
