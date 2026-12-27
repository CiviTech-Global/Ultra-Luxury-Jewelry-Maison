import type { Metadata } from 'next';
import { policy } from '@eleve/shared';
import { Gifts } from '@/components/gifts';
import { Pic } from '@/components/pic';
export const metadata: Metadata = { title: 'Gifts', description: 'Find a piece by occasion and budget. Wrapped, with a handwritten card.' };
export default () => <div className="sheet"><div className="wrap pagehead"><h1 className="t1">Gifts</h1><p className="lead quiet">Two questions, and we’ll narrow it down.</p></div><Gifts />
  <section className="room"><div className="wrap duo"><div className="plate"><Pic name="e-gift" alt="A pendant in an open obsidian-coloured box, on ivory" sizes="(max-width: 48rem) 100vw, 50vw" /></div><div><h2 className="t1">How it arrives</h2><p className="lead quiet">In its box, inside a plain outer carton that doesn’t say what it is. If you mark the order as a gift at checkout, we wrap the box and write your message by hand, up to {policy.giftMessage} characters. The invoice goes to you by email, not into the parcel.</p><p className="lead quiet">Not sure of a ring size? Choose the nearest. We can usually alter it later, except for bands set with stones all the way round.</p></div></div></section></div>;
