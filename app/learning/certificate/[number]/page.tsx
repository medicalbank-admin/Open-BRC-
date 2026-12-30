import type {Metadata} from 'next';
import {LearningCertificate} from '@/components/learning/LearningCertificate';
export const metadata:Metadata={title:'Course Certificate — OBRC',robots:{index:false,follow:false}};
export default async function CertificatePage({params}:{params:Promise<{number:string}>}){const {number}=await params;return <LearningCertificate number={number}/>;}
