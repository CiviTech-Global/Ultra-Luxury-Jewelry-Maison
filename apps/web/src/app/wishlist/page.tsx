import type { Metadata } from 'next';
import { Wishlist } from '@/components/lists';
export const metadata: Metadata = { title: 'Wishlist', robots: { index: false } };
export default () => <div className="sheet"><div className="wrap pagehead"><h1 className="t1">Wishlist</h1></div><Wishlist /></div>;
