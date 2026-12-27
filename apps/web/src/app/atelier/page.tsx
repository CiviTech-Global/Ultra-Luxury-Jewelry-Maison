import type { Metadata } from 'next';
import { Bench } from '@/components/bench';
export const metadata: Metadata = { title: 'Ring atelier', description: 'Design an engagement ring in 3D: choose the stone, shape, weight, setting, metal, size and engraving.' };
export default () => <Bench />;
