import type {Metadata} from 'next';
import {LearnerClassroom} from '@/components/learning/LearnerClassroom';
export const metadata:Metadata={title:'Classroom — OBRC Learning Circle',robots:{index:false,follow:false}};
export default async function ClassroomPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;return <LearnerClassroom slug={slug}/>;}
