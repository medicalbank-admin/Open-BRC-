import type {Metadata} from 'next';
import {StaffShell} from '@/components/StaffShell';
import {LearningAnalytics} from '@/components/learning/LearningAnalytics';
export const metadata:Metadata={title:'Learner Performance — OBRC Staff',robots:{index:false,follow:false,nocache:true}};
export default function LearningAnalyticsPage(){return <StaffShell><LearningAnalytics/></StaffShell>;}
