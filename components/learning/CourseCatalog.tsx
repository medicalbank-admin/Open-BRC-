'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';

type Course = { id:string; slug:string; title:string; subtitle:string; description:string; category:string; cover_image_url?:string|null; instructor_name:string; course_level:string; course_language:string; estimated_duration:string; status:string; starts_at?:string|null; registration_deadline?:string|null; capacity?:number|null };
export function CourseCatalog() {
  const [courses,setCourses]=useState<Course[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  useEffect(()=>{ fetch('/api/learning/courses',{cache:'no-store'}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||'Unable to load courses.');setCourses(d.courses||[])}).catch(e=>setError(e.message)).finally(()=>setLoading(false)); },[]);
  const forthcoming=courses.filter(c=>c.status==='forthcoming');
  const active=courses.filter(c=>c.status==='active');
  const completed=courses.filter(c=>c.status==='completed');
  const card=(c:Course)=> <article key={c.id} className="border border-[#D7DBE0] bg-white flex flex-col">
    {c.cover_image_url ? <img src={c.cover_image_url} alt="" className="w-full h-40 object-cover"/> : <div className="h-32 bg-[#E8EEF5] flex items-center justify-center text-[#244B73] font-bold tracking-widest">OBRC LEARNING CIRCLE</div>}
    <div className="p-4 flex flex-col flex-1">
      <div className="flex flex-wrap gap-2 text-[11px] mb-2"><span className="px-2 py-1 bg-[#EAF0F6] text-[#1D3C5C]">{c.category}</span><span className="px-2 py-1 bg-[#F1F2F4]">{c.status==='forthcoming'?'FORTHCOMING':c.status==='active'?'ENROLMENT OPEN':'COMPLETED'}</span></div>
      <h3 className="text-[18px] font-bold mb-1">{c.title}</h3>
      {c.subtitle&&<p className="text-[13px] text-[#555] mb-2">{c.subtitle}</p>}
      <p className="text-[13px] text-[#444] line-clamp-3 mb-3">{c.description}</p>
      <div className="mt-auto text-[12px] text-[#555] space-y-1 mb-3"><p>{c.course_level} · {c.course_language}</p>{c.estimated_duration&&<p>Duration: {c.estimated_duration}</p>}{c.instructor_name&&<p>Instructor: {c.instructor_name}</p>}{c.starts_at&&<p>Starts: {new Date(c.starts_at).toLocaleDateString()}</p>}</div>
      <Link href={\`/learning/\${c.slug}\`} className="obrc-btn obrc-btn-primary w-full">{c.status==='forthcoming'?'View course & pre-register':c.status==='active'?'View course & enrol':'View course details'}</Link>
    </div>
  </article>;
  return <div className="obrc-container py-8">
    <section className="bg-[#F7F8FA] border border-[#D7DBE0] p-6 md:p-9 mb-8">
      <p className="text-[12px] font-bold tracking-[0.16em] text-[#1A5FB4] mb-2">OPEN BIOMEDICAL RESEARCH CIRCLE</p>
      <h1 className="text-[30px] md:text-[38px] font-bold text-[#1A1A1A] mb-3">OBRC Learning Circle</h1>
      <p className="text-[17px] text-[#333] max-w-[760px] mb-4">A structured learning space for knowledge, skills and professional development across disciplines. Learn through video lessons, guided summaries and assessments.</p>
      <div className="flex flex-wrap gap-3"><Link href="/learning/my-learning" className="obrc-btn obrc-btn-primary">My Learning</Link><span className="self-center text-[12px] text-[#555]">Use your existing OBRC account.</span></div>
    </section>
    {loading?<p className="py-8">Loading courses…</p>:error?<p className="border border-red-300 bg-red-50 p-4 text-red-800">{error}</p>:courses.length===0?<div className="border border-[#D7DBE0] p-8 text-center"><h2 className="text-xl font-bold mb-2">Courses are being prepared</h2><p className="text-[#555]">New learning opportunities will appear here when they are announced.</p></div>:<>
      {active.length>0&&<section className="mb-9"><h2 className="text-[22px] font-bold mb-4">Active Courses</h2><div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">{active.map(card)}</div></section>}
      {forthcoming.length>0&&<section className="mb-9"><h2 className="text-[22px] font-bold mb-4">Forthcoming Courses</h2><p className="text-[13px] text-[#555] mb-4">Pre-register to express your interest. You will be notified when the course opens.</p><div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">{forthcoming.map(card)}</div></section>}
      {completed.length>0&&<section className="mb-9"><h2 className="text-[22px] font-bold mb-4">Completed Courses</h2><div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">{completed.map(card)}</div></section>}
    </>}
  </div>;
}
