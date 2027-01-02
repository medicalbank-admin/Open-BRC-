'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const methods = ['Literature searching','Systematic reviews','Scoping reviews','Meta-analysis','Critical appraisal','Data extraction','Clinical data collection','Epidemiological research','Statistical analysis','Qualitative research','Scientific manuscript writing','Protocol development','Laboratory research','Molecular biology','Bioinformatics'];
const tools = ['PubMed','Google Scholar','Microsoft Excel','Zotero','Mendeley','EndNote','Rayyan','Covidence','SPSS','R','Stata','RevMan','GraphPad Prism','BLAST','MEGA','STRING','Cytoscape','Python','REDCap'];
const interests = ['Microbiology','Immunology','Molecular Biology','Virology','Infectious Diseases','Antimicrobial Resistance','Oncology','Genetics and Genomics','Biotechnology','Clinical Research','Epidemiology','Public Health','Medical Education','Pharmacology','Neuroscience','Metabolic Disorders','Bioinformatics','Evidence-Based Medicine'];
const responsibilities = ['Literature search and screening','Data extraction','Critical appraisal','Data collection','Statistical analysis','Bioinformatics analysis','Scientific writing','Protocol development','Reference management','Project coordination'];

function Field({label,required,children,hint}:{label:string;required?:boolean;children:React.ReactNode;hint?:string}) {
  return <div className="min-w-0"><label className="mb-1.5 block text-[13px] font-semibold text-[#243746]">{label}{required&&<span className="ml-1 text-[#a12b2b]">*</span>}</label>{children}{hint&&<p className="mt-1 text-[11px] leading-4 text-[#687782]">{hint}</p>}</div>;
}
const input = "w-full border border-[#cbd3d9] bg-white px-3 py-2.5 text-[13px] text-[#1d2932] outline-none focus:border-[#1a5fb4] focus:ring-2 focus:ring-[#1a5fb4]/10";
const textarea = input+" min-h-[88px] resize-y";
function CheckGrid({items,value,onChange}:{items:string[];value:string[];onChange:(v:string[])=>void}) {
  return <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">{items.map(item=><label key={item} className="flex items-start gap-2 text-[12px] leading-5 text-[#33434e]"><input type="checkbox" className="mt-1 accent-[#244b73]" checked={value.includes(item)} onChange={e=>onChange(e.target.checked?[...value,item]:value.filter(v=>v!==item))}/><span>{item}</span></label>)}</div>;
}
export function ResearcherSignupForm() {
  const router=useRouter();
  const [step,setStep]=useState(1);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [accepted,setAccepted]=useState(false);
  const [fullName,setFullName]=useState('');
  const [email,setEmail]=useState('');
  const [phone,setPhone]=useState('');
  const [country,setCountry]=useState('Pakistan');
  const [city,setCity]=useState('');
  const [designation,setDesignation]=useState('');
  const [institution,setInstitution]=useState('');
  const [degree,setDegree]=useState('');
  const [discipline,setDiscipline]=useState('');
  const [academicStatus,setAcademicStatus]=useState('Completed');
  const [graduationYear,setGraduationYear]=useState('');const [additionalQualifications,setAdditionalQualifications]=useState('');
  const [experience,setExperience]=useState<string[]>([]);
  const [previousProjects,setPreviousProjects]=useState('');const [publications,setPublications]=useState('');
  const [methodsSelected,setMethodsSelected]=useState<string[]>([]);
  const [software,setSoftware]=useState<string[]>([]);
  const [levels,setLevels]=useState<Record<string,string>>({});
  const [interestsSelected,setInterestsSelected]=useState<string[]>([]);
  const [statement,setStatement]=useState('');
  const [availability,setAvailability]=useState('');
  const [responsibilitiesSelected,setResponsibilitiesSelected]=useState<string[]>([]);
  const [orcid,setOrcid]=useState('');
  const [scholar,setScholar]=useState('');
  const [password,setPassword]=useState('');
  const [confirm,setConfirm]=useState('');
  const checks=useMemo(()=>[
    password.length>=8,/[A-Z]/.test(password),/[a-z]/.test(password),/[0-9]/.test(password),/[^A-Za-z0-9]/.test(password)
  ],[password]);
  const toggle=(setter:React.Dispatch<React.SetStateAction<string[]>>,current:string[],item:string,checked:boolean)=>setter(checked?[...current,item]:current.filter(x=>x!==item));
  const validateStep=(target:number)=>{
    if(target===1 && (!fullName.trim()||!email.includes('@'))) return 'Enter your full name and a valid email address.';
    if(target===2 && (!fullName.trim()||!email.includes('@')||!phone.trim()||!country.trim()||!city.trim()||!designation.trim()||!institution.trim())) return 'Complete all required personal and professional details.';
    if(target===3 && (!degree.trim()||!discipline.trim()||!graduationYear.trim())) return 'Complete your primary academic qualification.';
    if(target===4 && (!interestsSelected.length||statement.trim().length<20||!availability)) return 'Select at least one research interest and complete your research statement and availability.';
    return '';
  };
  const next=()=>{const message=validateStep(step);if(message){setError(message);return;}setError('');setStep(s=>Math.min(5,s+1));window.scrollTo({top:0,behavior:'smooth'});};
  const submit=async(e:React.FormEvent)=>{
    e.preventDefault();setError('');
    const requiredError=validateStep(4);if(requiredError){setError(requiredError);setStep(4);return;}
    if(password.length<8||checks.some(v=>!v)){setError('Use a password with at least 8 characters, uppercase and lowercase letters, a number and a special character.');setStep(5);return;}
    if(password!==confirm){setError('Passwords do not match.');return;}
    if(!accepted){setError('Please accept the required OBRC policies and declarations.');return;}
    setBusy(true);
    try{
      const metadata={
        full_name:fullName.trim(),affiliation:institution.trim(),institution:institution.trim(),phone:phone.trim(),country:country.trim(),city:city.trim(),
        professional_designation:designation.trim(),
        academic_qualifications:[{degree:degree.trim(),discipline:discipline.trim(),institution:institution.trim(),country:country.trim(),status:academicStatus,graduation_year:graduationYear},...additionalQualifications.split('\n').map(line=>line.split('|').map(x=>x.trim())).filter(parts=>parts[0]&&parts[1]).map(parts=>({degree:parts[0],discipline:parts[1],institution:parts[2]||institution.trim(),country:country.trim(),graduation_year:parts[3]||''}))],
        experience_categories:experience,
        previous_projects:previousProjects.split('\n').map(line=>line.split('|').map(x=>x.trim())).filter(parts=>parts[0]).map(parts=>({title:parts[0],contribution:parts[1]||'',institution:parts[2]||'',year:parts[3]||'',doi_or_url:parts[4]||''})),
        publications:publications.split('\n').map(line=>line.split('|').map(x=>x.trim())).filter(parts=>parts[0]).map(parts=>({title:parts[0],journal:parts[1]||'',year:parts[2]||'',doi_or_url:parts[3]||'',authorship_position:parts[4]||''})),
        methodologies:methodsSelected,
        software_skills:software.map(name=>({name,level:levels[name]||'Beginner',practical:true})),
        research_interests:interestsSelected,research_statement:statement.trim(),weekly_availability:availability,
        preferred_responsibilities:responsibilitiesSelected,orcid:orcid.trim(),google_scholar_url:scholar.trim()
      };
      const normalized=email.trim().toLowerCase();
      const {data,error:authError}=await createClient().auth.signUp({email:normalized,password,options:{data:metadata,emailRedirectTo:window.location.origin+'/auth/callback?next=/auth/confirmed'}});
      if(authError)throw authError;
      if(data.session){router.replace('/research/profile');router.refresh();}
      else router.replace('/auth/confirm?email='+encodeURIComponent(normalized));
    }catch(err){setError(err instanceof Error?err.message:'Unable to complete registration.');}
    finally{setBusy(false);}
  };
  const sectionTitle=['Account and identity','Personal and professional details','Academic qualifications','Research profile and competencies','Account security and declarations'];
  return <main className="min-h-screen bg-white text-[#1d2932]">
    <header className="border-b border-[#d7dbe0] bg-white"><div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6"><Link href="/" aria-label="OBRC home"><Image src="/IMG_7220.jpeg" alt="Open BioMedical Research Circle" width={190} height={92} priority className="h-12 w-[138px] object-contain"/></Link><Link href="/login" className="text-[13px] font-semibold text-[#1a5fb4] hover:underline">Already registered? Sign in</Link></div></header>
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6 border-b border-[#d7dbe0] pb-5"><p className="text-[11px] font-bold uppercase tracking-[.16em] text-[#526574]">OBRC researcher portal</p><h1 className="mt-2 text-[27px] font-semibold tracking-tight text-[#172f43]">Researcher registration</h1><p className="mt-2 max-w-2xl text-[13px] leading-6 text-[#56636d]">Create your OBRC account and academic research profile. Accurate information helps us identify suitable collaborative projects and responsibilities.</p><p className="mt-2 text-[11px] text-[#687782]"><span className="text-[#a12b2b]">*</span> Required fields. Previous research experience and publications are not mandatory.</p></div>
      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between gap-3"><span className="text-[12px] font-semibold text-[#263b4a]">Step {step} of 5 · {sectionTitle[step-1]}</span><span className="text-[11px] tabular-nums text-[#687782]">{step*20}%</span></div>
        <div className="h-1.5 w-full bg-[#edf0f2]"><div className="h-1.5 bg-[#244b73] transition-all" style={{width:(step*20)+'%'}}/></div>
        <div className="mt-3 grid grid-cols-5 gap-1">{sectionTitle.map((s,i)=><button key={s} type="button" onClick={()=>{if(i+1<step)setStep(i+1);}} className={'border-t-2 pt-2 text-left text-[10px] '+(i+1<=step?'border-[#244b73] text-[#244b73]':'border-[#d7dbe0] text-[#7a858d]')}>{['Account','Personal','Education','Research','Security'][i]}</button>)}</div>
      </div>
      <form onSubmit={submit} className="space-y-6">
        {error&&<div role="alert" className="border border-[#b42318] bg-[#fff5f4] px-4 py-3 text-[13px] text-[#8f1d16]">{error}</div>}
        {step===1&&<section className="space-y-4"><h2 className="text-[17px] font-semibold text-[#1c3448]">Account and identity</h2><div className="grid gap-4 sm:grid-cols-2"><Field label="Full legal name" required><input className={input} value={fullName} onChange={e=>setFullName(e.target.value)} autoComplete="name" required/></Field><Field label="Email address" required><input className={input} type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required/></Field></div><p className="text-[12px] leading-5 text-[#66737d]">Use an email address you can access. Email verification is required before signing in.</p></section>}
        {step===2&&<section className="space-y-4"><h2 className="text-[17px] font-semibold text-[#1c3448]">Personal and professional details</h2><div className="grid gap-4 sm:grid-cols-2"><Field label="Contact number (with country code)" required><input className={input} value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+92..." required/></Field><Field label="Country" required><input className={input} value={country} onChange={e=>setCountry(e.target.value)} required/></Field><Field label="City / Region" required><input className={input} value={city} onChange={e=>setCity(e.target.value)} required/></Field><Field label="Current professional designation" required><select className={input} value={designation} onChange={e=>setDesignation(e.target.value)} required><option value="">Select designation</option>{['Medical Student','Medical Graduate','Medical Doctor','Biomedical Scientist','Biotechnology Graduate','Medical Laboratory Scientist','Pharmacist','Public Health Professional','Researcher','Other'].map(x=><option key={x}>{x}</option>)}</select></Field><div className="sm:col-span-2"><Field label="Current institution / organization" required><input className={input} value={institution} onChange={e=>setInstitution(e.target.value)} placeholder="University, hospital or organization" required/></Field></div></div></section>}
        {step===3&&<section className="space-y-4"><h2 className="text-[17px] font-semibold text-[#1c3448]">Academic qualifications</h2><div className="grid gap-4 sm:grid-cols-2"><Field label="Highest / current degree" required><input className={input} value={degree} onChange={e=>setDegree(e.target.value)} placeholder="MBBS, MSc, BSc, PhD..." required/></Field><Field label="Discipline / specialization" required><input className={input} value={discipline} onChange={e=>setDiscipline(e.target.value)} placeholder="Medicine, Biotechnology..." required/></Field><Field label="Academic status" required><select className={input} value={academicStatus} onChange={e=>setAcademicStatus(e.target.value)}><option>Completed</option><option>Currently enrolled</option><option>Expected</option></select></Field><Field label="Graduation / expected year" required><input className={input} type="number" min="1950" max="2100" value={graduationYear} onChange={e=>setGraduationYear(e.target.value)} required/></Field></div><Field label="Additional qualifications (optional)" hint="Add one qualification per line using: Degree | Discipline | Institution | Graduation year"><textarea className={textarea} value={additionalQualifications} onChange={e=>setAdditionalQualifications(e.target.value)} placeholder="BSc | Medical Laboratory Technology | University Name | 2022"/></Field><Field label="Previous research experience" hint="Select all that apply. Select 'No previous research experience' if you are a beginner."><CheckGrid items={['No previous research experience','Academic research project','Laboratory-based research','Clinical research','Computational / bioinformatics research','Systematic review / meta-analysis','Published research','Other research experience']} value={experience} onChange={setExperience}/></Field><Field label="Previous research projects (optional)" hint="One project per line: Title | Your contribution | Institution | Year | DOI / URL"><textarea className={textarea} value={previousProjects} onChange={e=>setPreviousProjects(e.target.value)} placeholder="Project title | Data collection and analysis | University | 2025 | https://..."/></Field><Field label="Research publications (optional)" hint="One publication per line: Title | Journal | Year | DOI / URL | Authorship position"><textarea className={textarea} value={publications} onChange={e=>setPublications(e.target.value)} placeholder="Article title | Journal name | 2025 | https://doi.org/... | Co-author"/></Field></section>}
        {step===4&&<section className="space-y-5"><h2 className="text-[17px] font-semibold text-[#1c3448]">Research profile and competencies</h2><Field label="Research methodologies and techniques" hint="Select only methods you have actually used or studied."><CheckGrid items={methods} value={methodsSelected} onChange={setMethodsSelected}/></Field><Field label="Research software and databases" hint="For each selected tool, specify your proficiency."><div className="grid gap-2 sm:grid-cols-2">{tools.map(tool=><div key={tool} className="flex items-center gap-2 border-b border-[#edf0f2] py-1.5"><label className="flex min-w-0 flex-1 items-center gap-2 text-[12px]"><input type="checkbox" className="accent-[#244b73]" checked={software.includes(tool)} onChange={e=>toggle(setSoftware,software,tool,e.target.checked)}/>{tool}</label>{software.includes(tool)&&<select aria-label={tool+' proficiency'} className="border border-[#cbd3d9] bg-white px-2 py-1 text-[11px]" value={levels[tool]||'Beginner'} onChange={e=>setLevels(v=>({...v,[tool]:e.target.value}))}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select>}</div>)}</div></Field><Field label="Research interests" required hint="Select at least one area."><CheckGrid items={interests} value={interestsSelected} onChange={setInterestsSelected}/></Field><Field label="Describe your specific research interests" required hint="Briefly describe the topics or questions you would like to investigate."><textarea className={textarea} value={statement} onChange={e=>setStatement(e.target.value)} required minLength={20}/></Field><div className="grid gap-4 sm:grid-cols-2"><Field label="Weekly research availability" required><select className={input} value={availability} onChange={e=>setAvailability(e.target.value)} required><option value="">Select weekly availability</option>{['1–3 hours','4–6 hours','7–10 hours','11–15 hours','More than 15 hours'].map(x=><option key={x}>{x}</option>)}</select></Field><Field label="ORCID iD (optional)"><input className={input} value={orcid} onChange={e=>setOrcid(e.target.value)} placeholder="0000-0000-0000-0000"/></Field><Field label="Google Scholar profile (optional)"><input className={input} type="url" value={scholar} onChange={e=>setScholar(e.target.value)} placeholder="https://scholar.google.com/..."/></Field></div><Field label="Preferred research responsibilities"><CheckGrid items={responsibilities} value={responsibilitiesSelected} onChange={setResponsibilitiesSelected}/></Field></section>}
        {step===5&&<section className="space-y-4"><h2 className="text-[17px] font-semibold text-[#1c3448]">Account security and declarations</h2><div className="grid gap-4 sm:grid-cols-2"><Field label="Create password" required><input className={input} type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} required/></Field><Field label="Confirm password" required><input className={input} type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} required/></Field></div><ul className="grid gap-1 text-[11px] text-[#5f6e78] sm:grid-cols-2">{['At least 8 characters','One uppercase letter','One lowercase letter','One number','One special character'].map((x,i)=><li key={x} className={checks[i]?'text-[#176b43]':'text-[#77838c]'}>{checks[i]?'✓':'○'} {x}</li>)}</ul><div className="border border-[#d7dbe0] bg-[#f7f8fa] p-4"><label className="flex items-start gap-3 text-[12px] leading-5 text-[#34434d]"><input type="checkbox" className="mt-1 accent-[#244b73]" checked={accepted} onChange={e=>setAccepted(e.target.checked)}/><span>I confirm that my information is accurate; I agree to the <Link href="/terms" target="_blank" className="text-[#1a5fb4] underline">Terms</Link>, <Link href="/privacy" target="_blank" className="text-[#1a5fb4] underline">Privacy Policy</Link>, <Link href="/ethics" target="_blank" className="text-[#1a5fb4] underline">Research Ethics &amp; Integrity Policy</Link> and <Link href="/policies" target="_blank" className="text-[#1a5fb4] underline">OBRC policies</Link>. I understand collaboration is voluntary, authorship is based on qualifying contributions, and registration does not guarantee project placement, publication or employment. I agree to protect confidential research information and follow approved study protocols.</span></label></div><p className="text-[11px] leading-5 text-[#65727b]">You can update your academic profile after registration. You must upload a current CV in your researcher profile after email verification and before project enrollment.</p></section>}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d7dbe0] pt-5"><button type="button" disabled={step===1||busy} onClick={()=>{setError('');setStep(s=>Math.max(1,s-1));}} className="border border-[#cbd3d9] px-4 py-2.5 text-[13px] font-semibold text-[#34434d] disabled:opacity-40">Previous</button>{step<5?<button type="button" onClick={next} className="bg-[#244b73] px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-[#183a5d]">Continue to next section</button>:<button type="submit" disabled={busy} className="bg-[#244b73] px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-[#183a5d] disabled:opacity-50">{busy?'Creating account…':'Create researcher account'}</button>}</div>
      </form>
      <p className="mt-8 border-t border-[#d7dbe0] pt-4 text-[11px] leading-5 text-[#6b7780]">Open BioMedical Research Circle (OBRC) · Researcher registration. Contact: obrcofficial.info@gmail.com</p>
    </div>
  </main>;
}
