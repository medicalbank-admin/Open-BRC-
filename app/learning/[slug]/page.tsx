import type { Metadata } from 'next';
import { CourseDetail } from '@/components/learning/CourseDetail';
export const metadata:Metadata={title:'Course — OBRC Learning Circle'};
export default async function LearningCoursePage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;return <CourseDetail slug={slug}/>;}
