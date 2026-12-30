'use client';
import React,{useEffect,useState} from 'react';
import Link from 'next/link';
type Course={id:string;slug:string;title:string;subtitle:string;description:string;category:string;instructor_name:string;instructor_bio:string;course_level:string;course_language:string;estimated_duration:string;learning_objectives:string[];status:string;starts_at?:string|null;registration_deadline?:string|null;capacity?:number|null;enrolment_type:string;};
export function CourseDetail({slug}:{slug:string}) {
 const [course,setCourse]=useState<Course|null>(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 useEffect(()=>{fetch('/api/learning/courses?slug='+encodeURIComponent(slug),{cache:'no-store'}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||'Unable to load course.');setCourse((d.courses||[])[0]||null)}).catch(e=>setError(e.message)).finally(()=>setLoading(false));},[slug]);
 const register=async()=>{if(!course)return;setBusy(true);setError('');setMessage('');try{const r=await fetch('/api/learning/preregister',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({courseId:course.id})});const d=await r.json();if(r.status===401){window.location.href='/login?next='+encodeURIComponent('/learning/'+slug);return}if(!r.ok)throw new Error(d.error||'Registration failed.');setMessage(d.message||'Registration successful.')}catch(e){setError(e instanceof Error?e.message:'Registration failed.')}finally{setBusy(false)}};
 if(loading)return <div className="obrc-container py-10">Loading course…</div>;
 if(error&&!course)return <div className="obrc-container py-10"><p className="text-red-700">{error}</p><Link href="/learning" className="obrc-link">Back to Learning Circle</Link></div>;
 if(!course)return <div className="obrc-container py-10"><h1 className="text-2xl font-bold">Course not found</h1><Link href="/learning" className="obrc-link">Browse courses</Link></div>;
 const forthcoming=course.status==='forthcoming',active=course.status==='active';
 return <div className="obrc-container py-8 max-w-[980px]">
  <Link href="/learning" className="obrc-link text-[13px]">← Learning Circle</Link>
  <div className="border border-[#D7DBE0] mt-4">
   <div className="bg-[#F7F8FA] p-6 md:p-9 border-b border-[#D7DBE0]"><div className="text-[11px] tracking-widest font-bold text-[#1A5FB4] mb-2">{course.category.toUpperCase()} · {course.status.toUpperCase()}</div><h1 className="text-[30px] font-bold mb-2">{course.title}</h1>{course.subtitle&&<p className="text-lg text-[#444]">{course.subtitle}</p>}</div>
   <div className="p-6 md:p-8 grid md:grid-cols-[minmax(0,1fr)_260px] gap-8">
    <div><h2 className="text-xl font-bold mb-2">About this course</h2><p className="whitespace-pre-line text-[14px] leading-7 mb-6">{course.description}</p>
    {course.learning_objectives?.length>0&&<><h2 className="text-lg font-bold mb-2">Learning objectives</h2><ul className="list-disc pl-5 space-y-2 mb-6">{course.learning_objectives.map((x,i)=><li key={i}>{x}</li>)}</ul></>}
    {course.instructor_name&&<section className="border-t border-[#D7DBE0] pt-4"><h2 className="font-bold mb-1">Instructor</h2><p>{course.instructor_name}</p>{course.instructor_bio&&<p className="text-[13px] text-[#555] mt-1">{course.instructor_bio}</p>}</section>}
    </div>
    <aside className="bg-[#F7F8FA] border border-[#D7DBE0] p-4 h-fit"><h2 className="font-bold text-lg mb-3">Course information</h2><div className="text-[13px] space-y-2 mb-4"><p><strong>Level:</strong> {course.course_level}</p><p><strong>Language:</strong> {course.course_language}</p>{course.estimated_duration&&<p><strong>Duration:</strong> {course.estimated_duration}</p>}{course.starts_at&&<p><strong>Starts:</strong> {new Date(course.starts_at).toLocaleString()}</p>}{course.capacity&&<p><strong>Capacity:</strong> {course.capacity} learners</p>}</div>
    {(forthcoming||active)&&course.enrolment_type!=='invitation'?<button disabled={busy} onClick={register} className="obrc-btn obrc-btn-primary w-full">{busy?'Processing…':forthcoming?'Pre-register now':course.enrolment_type==='approval'?'Request enrolment':'Enrol and start learning'}</button>:<p className="text-[13px] text-[#555]">{course.enrolment_type==='invitation'?'This course is available by invitation.':'This course is not currently accepting registrations.'}</p>}
    {message&&<p role="status" className="mt-3 text-[13px] text-green-800">{message}</p>}{error&&<p role="alert" className="mt-3 text-[13px] text-red-700">{error}</p>}
    <p className="text-[11px] text-[#666] mt-3">Use your existing OBRC account. No separate Learning Circle registration is required.</p></aside>
   </div>
  </div>
 </div>;
}
