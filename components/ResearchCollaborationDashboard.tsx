'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

type Project = any;
type Enrollment = any;
type Certificate = any;
const panel = 'border border-[#d7dbe0] bg-white';
const btn = 'inline-flex items-center justify-center border border-[#b9c5ce] px-3 py-2 text-[12px] font-semibold text-[#244b73] hover:bg-[#f5f7f9] disabled:opacity-50';
const primary = 'inline-flex items-center justify-center bg-[#244b73] px-3 py-2 text-[12px] font-semibold text-white hover:bg-[#183a5d] disabled:opacity-50';
function Status({value}:{value:string}) {
  const label=(value||'').replaceAll('_',' ');
  const color=['active','accepted','completed'].includes(value)?'text-[#176b43]':value==='rejected'||value==='removed'?'text-[#a12b2b]':'text-[#8a5a12]';
  return <span className={'text-[11px] font-semibold uppercase tracking-wide '+color}>{label}</span>;
}
export function ResearchCollaborationDashboard() {
  const [tab,setTab]=useState<'projects'|'mine'|'certificates'>(()=>{if(typeof window==='undefined')return 'projects';const requested=new URLSearchParams(window.location.search).get('tab');return requested==='certificates'||requested==='mine'?requested:'projects';});
  const [projects,setProjects]=useState<Project[]>([]);const [researcherProfile,setResearcherProfile]=useState<any>(null);
  const [enrollments,setEnrollments]=useState<Enrollment[]>([]);
  const [deliverables,setDeliverables]=useState<any[]>([]);
  const [certificates,setCertificates]=useState<Certificate[]>([]);const [notifications,setNotifications]=useState<any[]>([]);
  const [selected, setSelected]=useState<Record<string,string>>({});
  const [notes,setNotes]=useState<Record<string,string>>({});
  const [experience,setExperience]=useState<Record<string,string>>({});
  const [availability,setAvailability]=useState<Record<string,string>>({});
  const [openApply,setOpenApply]=useState('');
  const [files,setFiles]=useState<Record<string,File|null>>({});
  const [titles,setTitles]=useState<Record<string,string>>({});
  const [descriptions,setDescriptions]=useState<Record<string,string>>({});
  const [busy,setBusy]=useState('');
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const refresh=async()=>{
    setLoading(true);setError('');
    try{
      const [p,m,c,profileResult,notificationResult]=await Promise.all([
        fetch('/api/research?mode=projects',{cache:'no-store'}).then(r=>r.json()),
        fetch('/api/research?mode=mine',{cache:'no-store'}).then(r=>r.json()),
        fetch('/api/research?mode=certificates',{cache:'no-store'}).then(r=>r.json()),
        fetch('/api/research?mode=profile',{cache:'no-store'}).then(r=>r.json()),
        fetch('/api/research?mode=notifications',{cache:'no-store'}).then(r=>r.json())
      ]);
      if(p.error||m.error||c.error||profileResult.error||notificationResult.error)throw new Error(p.error||m.error||c.error||profileResult.error||notificationResult.error);
      setResearcherProfile(profileResult.researcher);setProjects(p.projects||[]);setEnrollments(m.enrollments||[]);setDeliverables(m.deliverables||[]);setCertificates(c.certificates||[]);setNotifications(notificationResult.notifications||[]);
    }catch(e){setError(e instanceof Error?e.message:'Unable to load research workspace.');}
    finally{setLoading(false);}
  };
  useEffect(()=>{void refresh();},[]);
  const submitEnrollment=async(project:Project)=>{
    const roleId=selected[project.id];if(!roleId){setError('Select an available project responsibility.');return;}
    if((notes[project.id]||'').trim().length<20){setError('Provide at least 20 characters explaining why you are interested in this responsibility.');return;}if(!availability[project.id]){setError('Specify your weekly availability for this project.');return;}
    setBusy('enroll:'+project.id);setError('');setNotice('');
    try{
      const response=await fetch('/api/research',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'enroll',project_id:project.id,role_id:roleId,application_note:notes[project.id]||'',relevant_experience:experience[project.id]||'',availability:availability[project.id]})});
      const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to submit enrollment.');
      setNotice('Your project application has been submitted for administrator review.');setOpenApply('');await refresh();setTab('mine');
    }catch(e){setError(e instanceof Error?e.message:'Unable to submit application.');}
    finally{setBusy('');}
  };
  const uploadDeliverable=async(enrollment:Enrollment)=>{
    const file=files[enrollment.id];if(!file){setError('Choose a file to submit.');return;}
    if(!titles[enrollment.id]?.trim()){setError('Enter a title for your deliverable.');return;}
    setBusy('upload:'+enrollment.id);setError('');setNotice('');
    try{
      const form=new FormData();form.append('action','submit_deliverable');form.append('enrollment_id',enrollment.id);form.append('title',titles[enrollment.id]);form.append('description',descriptions[enrollment.id]||'');form.append('file',file);
      const response=await fetch('/api/research',{method:'POST',body:form});const result=await response.json();if(!response.ok)throw new Error(result.error||'Upload failed.');
      setNotice('Your deliverable has been submitted successfully.');setFiles(v=>({...v,[enrollment.id]:null}));await refresh();
    }catch(e){setError(e instanceof Error?e.message:'Unable to upload deliverable.');}
    finally{setBusy('');}
  };
  const markNotificationRead=async(id:string)=>{try{const response=await fetch('/api/research',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'mark_notification_read',notification_id:id})});const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to update notification.');await refresh();}catch(e){setError(e instanceof Error?e.message:'Unable to update notification.');}};
  const finishWork=async(enrollment:Enrollment)=>{
    if(!window.confirm('Submit a completion request for your assigned responsibility? Ensure all required deliverables have been uploaded.'))return;
    setBusy('finish:'+enrollment.id);setError('');setNotice('');
    try{
      const response=await fetch('/api/research',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'finish_work',enrollment_id:enrollment.id,project_id:enrollment.project_id})});
      const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to submit completion request.');
      setNotice('Your completion request has been sent for review.');await refresh();
    }catch(e){setError(e instanceof Error?e.message:'Unable to submit completion request.');}
    finally{setBusy('');}
  };
  const activeCount=enrollments.filter(e=>!['rejected','withdrawn','removed'].includes(e.status)).length;
  return <div className="obrc-container py-7">
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[#d7dbe0] pb-4"><div><p className="text-[11px] font-bold uppercase tracking-[.14em] text-[#60717d]">Researcher workspace</p><h1 className="mt-1 text-[25px] font-semibold text-[#172f43]">Research collaboration</h1><p className="mt-1 text-[13px] text-[#586873]">Explore projects, apply for defined responsibilities and manage your research contributions.</p></div><div className="flex gap-2"><Link href="/research/profile" className={btn}>Edit academic profile</Link><Link href="/account" className={btn}>Account</Link></div></div>
    <div className="mb-5 grid gap-3 sm:grid-cols-3"><div className={panel+' p-3'}><p className="text-[22px] font-semibold tabular-nums text-[#173b56]">{projects.length}</p><p className="text-[11px] text-[#63717a]">Published projects</p></div><div className={panel+' p-3'}><p className="text-[22px] font-semibold tabular-nums text-[#173b56]">{activeCount}</p><p className="text-[11px] text-[#63717a]">My applications and assignments</p></div><div className={panel+' p-3'}><p className="text-[22px] font-semibold tabular-nums text-[#173b56]">{certificates.length}</p><p className="text-[11px] text-[#63717a]">Certificates issued</p></div></div>
    <div role="tablist" aria-label="Research collaboration sections" className="mb-5 flex flex-wrap border-b border-[#d7dbe0]">{([['projects','Explore projects'],['mine','My projects'],['certificates','My certificates']] as const).map(([key,label])=><button key={key} role="tab" aria-selected={tab===key} onClick={()=>setTab(key)} className={'border-b-2 px-4 py-3 text-[13px] '+(tab===key?'border-[#244b73] font-semibold text-[#173b56]':'border-transparent text-[#5c6b75] hover:text-[#1a5fb4]')}>{label}</button>)}</div>
    {(!researcherProfile||researcherProfile.profile_status!=='active')&&<div className="mb-4 border border-[#e7d5a7] bg-[#fffaf0] p-3 text-[12px] text-[#805b16]">Your researcher profile needs completion before you can enroll in a project. <Link href="/research/profile" className="font-semibold underline">Complete your academic profile</Link>.</div>}
    {notifications.length>0&&<section className="mb-4 border border-[#d7dbe0] bg-[#f7f8fa] p-3"><div className="mb-2 flex items-center justify-between"><h2 className="text-[12px] font-semibold text-[#243b4b]">Research notifications</h2><span className="text-[10px] text-[#687782]">{notifications.filter(n=>!n.read_at).length} unread</span></div><div className="space-y-2">{notifications.map(n=><div key={n.id} className="flex flex-wrap items-start justify-between gap-2 border-t border-[#e1e6e9] pt-2"><div className="min-w-0"><p className="text-[12px] font-semibold text-[#263f50]">{n.title}</p><p className="text-[11px] leading-5 text-[#596873]">{n.message}</p>{n.link&&<Link href={n.link} className="text-[10px] text-[#1a5fb4] underline">Open related section</Link>}</div>{!n.read_at&&<button type="button" className={btn} onClick={()=>void markNotificationRead(n.id)}>Mark read</button>}</div>)}</div></section>}\n    {(!researcherProfile||researcherProfile.profile_status!=='active')&&<div className="mb-4 border border-[#e7d5a7] bg-[#fffaf0] p-3 text-[12px] text-[#805b16]">Your researcher profile needs completion before you can enroll in a project. <Link href="/research/profile" className="font-semibold underline">Complete your academic profile</Link>.</div>}
    {error&&<div role="alert" className="mb-4 border border-[#b42318] bg-[#fff5f4] p-3 text-[12px] text-[#8f1d16]">{error}</div>}
    {notice&&<div role="status" className="mb-4 border border-[#b7d7c6] bg-[#f2faf5] p-3 text-[12px] text-[#176b43]">{notice}</div>}
    {loading?<p className="py-8 text-[13px] text-[#64717b]">Loading research workspace…</p>:<>
      {tab==='projects'&&<div className="space-y-4">{projects.length===0?<div className={panel+' p-5 text-[13px] text-[#5d6b75]'}>There are no published research projects available at present. Please check again later.</div>:projects.map(project=><article key={project.id} className={panel+' p-4 sm:p-5'}>
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[.12em] text-[#64727c]">{project.project_code||'OBRC research project'} · {project.discipline} · {project.project_type}</p><h2 className="mt-1 text-[18px] font-semibold text-[#173b56]">{project.title}</h2></div><Status value={project.status}/></div>
        <p className="mt-3 whitespace-pre-line text-[13px] leading-6 text-[#45545e]">{project.summary||project.background||'Project overview will be provided by the research team.'}</p>
        <div className="mt-4 grid gap-3 border-t border-[#e2e6e9] pt-3 sm:grid-cols-2"><div><p className="text-[11px] font-semibold text-[#324653]">Objectives</p><ul className="mt-1 list-disc space-y-1 pl-4 text-[12px] text-[#56636d]">{(project.objectives||[]).map((x:string,i:number)=><li key={i}>{x}</li>)}</ul></div><div><p className="text-[11px] font-semibold text-[#324653]">Project information</p><p className="mt-1 text-[12px] leading-5 text-[#56636d]">Supervisor: {project.supervisor_name||'To be announced'}<br/>Affiliation: {project.supervisor_affiliation||'Not specified'}<br/>Start: {project.starts_at||'To be announced'}<br/>Target completion: {project.target_completion||'To be announced'}<br/>Enrollment opens: {project.enrollment_opens_at?new Date(project.enrollment_opens_at).toLocaleString():'Not specified'}<br/>Enrollment closes: {project.enrollment_closes_at?new Date(project.enrollment_closes_at).toLocaleString():'Not specified'}</p></div></div>
        <details className="mt-3 border-t border-[#e2e6e9] pt-3"><summary className="cursor-pointer text-[12px] font-semibold text-[#1a5fb4]">Full methodology, eligibility, deliverables and publication information</summary><div className="mt-3 grid gap-3 text-[12px] leading-5 text-[#4e5d67] sm:grid-cols-2"><div><strong>Background and rationale</strong><p className="whitespace-pre-line">{project.background||'Not provided.'}</p></div><div><strong>Methodology</strong><p className="whitespace-pre-line">{project.methodology||'Not specified.'}</p></div><div><strong>Eligibility and skills</strong><p>{project.eligibility||'No additional eligibility criteria specified.'}</p><p className="mt-1">Skills: {(project.required_skills||[]).join(', ')||'Not specified.'}</p><p>Software: {(project.software_required||[]).join(', ')||'Not specified.'}</p></div><div><strong>Expected deliverables</strong><p>{(project.deliverables||[]).join('; ')||'As assigned by the project lead.'}</p></div><div><strong>Publication and authorship</strong><p>{project.publication_plan||'Publication or dissemination plans will be communicated by the project team.'}</p><p className="mt-1">{project.authorship_policy}</p></div></div></details>
        <div className="mt-4 border-t border-[#e2e6e9] pt-3"><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h3 className="text-[13px] font-semibold text-[#243b4b]">Available responsibilities</h3>{project.status==='open'&&<button type="button" className={btn} disabled={!researcherProfile||researcherProfile.profile_status!=='active'} onClick={()=>setOpenApply(openApply===project.id?'':project.id)}>{openApply===project.id?'Close enrollment form':'Apply for a responsibility'}</button>}</div>
          <div className="grid gap-2 md:grid-cols-2">{(project.research_project_roles||[]).map((role:any)=><div key={role.id} className="border border-[#e0e5e8] p-3"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-[12px] text-[#253d4e]">{role.role_title}</strong><span className="text-[10px] font-semibold text-[#536d7c]">{role.availability?.available??0} of {role.capacity} positions available</span></div><p className="mt-1 text-[11px] leading-5 text-[#63717a]">{role.description}</p>{Array.isArray(role.responsibilities)&&role.responsibilities.length>0&&<ul className="mt-1 list-disc pl-4 text-[11px] leading-5 text-[#63717a]">{role.responsibilities.map((item:string,i:number)=><li key={i}>{item}</li>)}</ul>}{role.eligibility&&<p className="mt-1 text-[11px] text-[#63717a]">Eligibility: {role.eligibility}</p>}{role.required_skills?.length>0&&<p className="mt-1 text-[11px] text-[#63717a]">Skills: {role.required_skills.join(', ')}</p>}</div>)}</div>
          {openApply===project.id&&<div className="mt-4 border border-[#b9c8d2] bg-[#f8fafb] p-4"><h4 className="text-[13px] font-semibold text-[#20394c]">Project enrollment application</h4><div className="mt-3 grid gap-3"><label className="text-[12px] font-semibold">Select responsibility<select className="mt-1 block w-full border border-[#cbd3d9] bg-white p-2.5 text-[12px]" value={selected[project.id]||''} onChange={e=>setSelected(v=>({...v,[project.id]:e.target.value}))}><option value="">Choose an available role</option>{(project.research_project_roles||[]).filter((r:any)=>r.is_open&&(r.availability?.available??0)>0).map((r:any)=><option key={r.id} value={r.id}>{r.role_title} · {r.availability?.available} available</option>)}</select></label><label className="text-[12px] font-semibold">Relevant experience and skills<textarea className="mt-1 block min-h-16 w-full border border-[#cbd3d9] bg-white p-2.5 text-[12px]" value={experience[project.id]||''} onChange={e=>setExperience(v=>({...v,[project.id]:e.target.value}))} placeholder="Describe relevant experience, methods or software you can contribute."/></label><label className="text-[12px] font-semibold">Why are you interested in this responsibility?<textarea className="mt-1 block min-h-16 w-full border border-[#cbd3d9] bg-white p-2.5 text-[12px]" value={notes[project.id]||''} onChange={e=>setNotes(v=>({...v,[project.id]:e.target.value}))} minLength={20}/></label><label className="text-[12px] font-semibold">Weekly availability for this project<select className="mt-1 block w-full border border-[#cbd3d9] bg-white p-2.5 text-[12px]" value={availability[project.id]||''} onChange={e=>setAvailability(v=>({...v,[project.id]:e.target.value}))}><option value="">Select availability</option>{['1–3 hours','4–6 hours','7–10 hours','11–15 hours','More than 15 hours'].map(x=><option key={x}>{x}</option>)}</select></label><div className="flex flex-wrap gap-2"><button type="button" disabled={busy==='enroll:'+project.id} className={primary} onClick={()=>void submitEnrollment(project)}>{busy==='enroll:'+project.id?'Submitting…':'Submit enrollment application'}</button><button type="button" className={btn} onClick={()=>setOpenApply('')}>Cancel</button></div><p className="text-[10px] leading-4 text-[#687782]">Your application reserves a place while pending review. A position is not confirmed until OBRC approves your application. Role capacity is enforced by the database.</p></div></div>}
        </div>
      </article>)}</div>}
      {tab==='mine'&&<div className="space-y-3">{enrollments.length===0?<div className={panel+' p-5 text-[13px] text-[#5d6b75]'}>You have not applied to any research projects yet. Explore available projects to get started.</div>:enrollments.map(e=><article key={e.id} className={panel+' p-4'}><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-[10px] uppercase tracking-wide text-[#65737d]">{e.research_projects?.project_code||'OBRC project'}</p><h3 className="text-[15px] font-semibold text-[#173b56]">{e.research_projects?.title||'Research project'}</h3><p className="mt-1 text-[12px] text-[#586873]">Assigned responsibility: <strong>{e.research_project_roles?.role_title||'—'}</strong></p></div><Status value={e.status}/></div><p className="mt-2 text-[11px] text-[#66737d]">Supervisor: {e.research_projects?.supervisor_name||'To be announced'}</p>
        <div className="mt-3 border-t border-[#e2e6e9] pt-3"><h4 className="text-[12px] font-semibold">Deliverables</h4>{deliverables.filter(d=>d.enrollment_id===e.id).map(d=><div key={d.id} className="mt-2 flex flex-wrap items-center justify-between gap-2 border-b border-[#edf0f2] py-2 text-[11px]"><span>{d.title} · <Status value={d.status}/>{d.reviewer_note&&<p className="mt-1 text-[#6a7780]">Review note: {d.reviewer_note}</p>}</span><span className="text-[#66737d]">{d.file_name}</span></div>)}
        {['active','approved','revision_required'].includes(e.status)&&<div className="mt-3 grid gap-2 sm:grid-cols-2"><label className="text-[11px] font-semibold">Deliverable title<input className="mt-1 block w-full border border-[#cbd3d9] p-2 text-[12px]" value={titles[e.id]||''} onChange={ev=>setTitles(v=>({...v,[e.id]:ev.target.value}))} placeholder="e.g. Screening spreadsheet"/></label><label className="text-[11px] font-semibold">Upload file<input type="file" className="mt-1 block w-full text-[11px]" accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.png,.jpg,.jpeg" onChange={ev=>setFiles(v=>({...v,[e.id]:ev.target.files?.[0]||null}))}/></label><label className="text-[11px] font-semibold sm:col-span-2">Description (optional)<textarea className="mt-1 block w-full border border-[#cbd3d9] p-2 text-[12px]" value={descriptions[e.id]||''} onChange={ev=>setDescriptions(v=>({...v,[e.id]:ev.target.value}))}/></label><div className="flex flex-wrap gap-2 sm:col-span-2"><button type="button" className={btn} disabled={busy==='upload:'+e.id} onClick={()=>void uploadDeliverable(e)}>{busy==='upload:'+e.id?'Uploading…':'Upload deliverable'}</button><button type="button" className={primary} disabled={busy==='finish:'+e.id} onClick={()=>void finishWork(e)}>{busy==='finish:'+e.id?'Submitting…':'I have finished my work'}</button></div></div>}
        {e.status==='submitted_for_review'&&<p className="mt-3 border border-[#e7d5a7] bg-[#fffaf0] p-2 text-[11px] text-[#805b16]">Your completion request is awaiting administrator review.</p>}
        {e.status==='accepted'&&<p className="mt-3 border border-[#b7d7c6] bg-[#f2faf5] p-2 text-[11px] text-[#176b43]">Your assigned work has been accepted. Certificate issuance is managed by OBRC administrators.</p>}
        </div></article>)}</div>}
      {tab==='certificates'&&<div className="space-y-3">{certificates.length===0?<div className={panel+' p-5 text-[13px] text-[#5d6b75]'}>No research collaboration certificates have been issued to your account yet. Certificates will appear here after administrator verification.</div>:certificates.map(c=><div key={c.id} className={panel+' flex flex-wrap items-center justify-between gap-3 p-4'}><div><h3 className="text-[13px] font-semibold text-[#173b56]">{c.certificate_title}</h3><p className="mt-1 text-[11px] text-[#65737d]">{c.research_projects?.title} · {c.certificate_number}</p><p className="text-[10px] text-[#65737d]">Issued {new Date(c.issued_at).toLocaleDateString()}</p></div>{c.download_url?<a href={c.download_url} target="_blank" rel="noreferrer" className={primary}>View / Download PDF</a>:<span className="text-[11px] text-[#65737d]">Download temporarily unavailable</span>}</div>)}</div>}
    </>}
  </div>;
}
