import type {Metadata} from 'next';
import {MyLearning} from '@/components/learning/MyLearning';
export const metadata:Metadata={title:'My Learning — OBRC',robots:{index:false,follow:false}};
export default function MyLearningPage(){return <MyLearning/>;}
