import type { Metadata } from 'next';
import { Contact } from '@/components/contact';
export const metadata: Metadata = { title: 'Contact', description: "Write to ÉLÉVÉ." };
export default () => <div className="sheet"><div className="wrap pagehead"><h1 className="t1">Contact</h1></div><Contact /></div>;
