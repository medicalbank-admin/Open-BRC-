import type {Metadata} from 'next';
import {StaffShell} from '@/components/StaffShell';
import {StaffLearningManager} from '@/components/learning/StaffLearningManager';
export const metadata:Metadata={title:'Learning Management — OBRC Staff',robots:{index:false,follow:false,nocache:true}};
export default function StaffLearningPage(){return <StaffShell><StaffLearningManager/></StaffShell>;}
