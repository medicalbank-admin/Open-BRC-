import type { Metadata } from 'next';
import { CourseCatalog } from '@/components/learning/CourseCatalog';
export const metadata:Metadata={title:'Learning Circle — OBRC',description:'Explore forthcoming and active courses at the OBRC Learning Circle.'};
export default function LearningPage(){return <CourseCatalog/>;}
