import type {Metadata} from 'next';
import {StaffShell} from '@/components/StaffShell';
import {CurriculumManager} from '@/components/learning/CurriculumManager';
export const metadata:Metadata={title:'Course Curriculum — OBRC Staff',robots:{index:false,follow:false,nocache:true}};
export default function StaffLearningCurriculumPage(){return <StaffShell><CurriculumManager/></StaffShell>;}
