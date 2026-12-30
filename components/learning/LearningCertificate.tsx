'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

type CertificateData = {
  recipientName: string;
  course?: { title?: string };
  certificate: { issued_at?: string; certificate_number: string };
};

function LaurelSeal() {
  return (
    <div className="lc-seal" aria-hidden="true">
      <svg viewBox="0 0 160 160" role="img">
        <circle cx="80" cy="80" r="72" fill="#e5bd55" stroke="#9c6c13" strokeWidth="3" />
        <circle cx="80" cy="80" r="63" fill="none" stroke="#fff0b7" strokeWidth="2" />
        <circle cx="80" cy="80" r="54" fill="none" stroke="#9c6c13" strokeWidth="1.5" strokeDasharray="2 3" />
        <path d="M43 111 C24 91 27 60 48 43 M117 111 C136 91 133 60 112 43" fill="none" stroke="#77500d" strokeWidth="3" />
        {Array.from({ length: 6 }).map((_, i) => (
          <g key={i} fill="#77500d">
            <ellipse cx={38 + i * 2.1} cy={94 - i * 9} rx="5" ry="10" transform={`rotate(-38 ${38 + i * 2.1} ${94 - i * 9})`} />
            <ellipse cx={122 - i * 2.1} cy={94 - i * 9} rx="5" ry="10" transform={`rotate(38 ${122 - i * 2.1} ${94 - i * 9})`} />
          </g>
        ))}
        <path d="M53 91 L80 105 L107 91 L107 68 L80 80 L53 68 Z" fill="#164c3a" stroke="#082e24" strokeWidth="2" />
        <path d="M53 68 L80 80 L107 68 L80 56 Z" fill="#f8e8b3" stroke="#164c3a" strokeWidth="2" />
        <path d="M71 48 L89 48 L85 57 L75 57 Z M80 36 L94 43 L80 50 L66 43 Z" fill="#164c3a" />
        <path d="M80 82 C68 87 68 98 80 102 C92 98 92 87 80 82 M80 86 L80 98 M73 90 L87 94" fill="none" stroke="#e5bd55" strokeWidth="2" />
      </svg>
      <span>OBRC</span>
    </div>
  );
}

export function LearningCertificate({ number }: { number: string }) {
  const [data, setData] = useState<CertificateData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/learning/certificates/' + encodeURIComponent(number), { cache: 'no-store' })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Unable to load certificate.');
        setData(d);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [number]);

  if (loading) return <div className="obrc-container py-10">Loading certificate…</div>;
  if (error || !data) return <div className="obrc-container py-10"><p className="text-red-700 mb-4">{error || 'Certificate unavailable.'}</p><Link href="/learning/my-learning" className="obrc-btn">Back to My Learning</Link></div>;

  const issued = data.certificate.issued_at
    ? new Date(data.certificate.issued_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    : '—';

  return (
    <main className="lc-page obrc-container max-w-[1120px] py-7">
      <div className="lc-actions print:hidden">
        <Link href="/learning/my-learning" className="obrc-link">← My Learning</Link>
        <button className="obrc-btn obrc-btn-primary" onClick={() => window.print()}>Print / Save as PDF</button>
      </div>

      <article className="lc-certificate" aria-label="OBRC Learning Circle certificate of completion">
        <div className="lc-inner">
          <div className="lc-corner lc-corner-tl" />
          <div className="lc-corner lc-corner-br" />

          <header className="lc-brand">
            <div className="lc-logo-wrap">
              <img src="/IMG_7220.jpeg" alt="Open BioMedical Research Circle logo" className="lc-logo" />
            </div>
            <div className="lc-brand-divider" />
            <div className="lc-brand-copy">
              <div className="lc-brand-name">OPEN BIOMEDICAL<br />RESEARCH CIRCLE</div>
              <div className="lc-brand-tagline">Research <i>•</i> Education <i>•</i> Collaboration</div>
            </div>
          </header>

          <div className="lc-title-wrap">
            <h1>Certificate of Completion</h1>
            <div className="lc-ornament"><span /><b>◇</b><span /></div>
          </div>

          <p className="lc-intro">This certificate is proudly presented to</p>
          <h2 className="lc-recipient">{data.recipientName}</h2>
          <div className="lc-name-rule"><span /></div>

          <p className="lc-course-intro">for successfully completing the course</p>
          <h3 className="lc-course">{data.course?.title || 'Learning Circle Course'}</h3>
          <p className="lc-description">
            This certificate recognises completion of the learning modules<br className="lc-desktop-break" />
            and assessments made available through the OBRC Learning Circle.
          </p>

          <div className="lc-details">
            <div className="lc-detail">
              <strong>{issued}</strong>
              <span>Date of issue</span>
            </div>
            <LaurelSeal />
            <div className="lc-detail">
              <strong>OBRC Learning Circle</strong>
              <span>Issuing programme</span>
            </div>
          </div>

          <footer className="lc-footer">
            <p><span>Certificate number:</span> <strong>{data.certificate.certificate_number}</strong></p>
            <small>Issued as a record of course completion by the OBRC Learning Circle.</small>
          </footer>
        </div>
      </article>

      <style jsx global>{`
        .lc-page { color: #182a23; }
        .lc-actions { display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:18px; }
        .lc-certificate { position:relative; padding:11px; background:linear-gradient(135deg,#f5df9d,#b98522 18%,#f8e9bd 36%,#a87518 68%,#f4dda0); box-shadow:0 12px 35px rgba(25,37,29,.12); }
        .lc-inner { position:relative; overflow:hidden; min-height:650px; padding:34px 5.5% 26px; text-align:center; border:2px solid #95691d; outline:1px solid rgba(255,255,255,.85); outline-offset:-7px; background:radial-gradient(ellipse at 50% 42%,#fffef9 0%,#fffdf5 62%,#f6edda 100%); }
        .lc-inner:before,.lc-inner:after { content:"";position:absolute; width:250px;height:250px;pointer-events:none;opacity:.95; }
        .lc-inner:before { top:-155px;left:-145px;background:linear-gradient(145deg,#0d3b2d 0 45%,#d2a33b 45% 53%,#f8e6b0 53%);transform:rotate(0deg); }
        .lc-inner:after { right:-155px;bottom:-165px;background:linear-gradient(325deg,#0d3b2d 0 45%,#d2a33b 45% 53%,#f8e6b0 53%); }
        .lc-corner { position:absolute; z-index:1; width:38px;height:38px;border-color:#c08a25;opacity:.9; }
        .lc-corner-tl {top:13px;left:13px;border-top:3px double;border-left:3px double;}
        .lc-corner-br {bottom:13px;right:13px;border-bottom:3px double;border-right:3px double;}
        .lc-brand {position:relative;z-index:2;display:flex;align-items:center;justify-content:center;gap:20px;margin:0 auto 24px;max-width:720px;text-align:left;}
        .lc-logo-wrap {width:112px;height:100px;display:flex;align-items:center;justify-content:center;flex:none;}
        .lc-logo {width:100%;height:100%;object-fit:contain;mix-blend-mode:multiply;}
        .lc-brand-divider {height:78px;width:2px;background:#b98a32;}
        .lc-brand-name {font-family:Georgia,serif;font-size:clamp(19px,2.6vw,31px);font-weight:700;line-height:1.08;letter-spacing:.015em;color:#123b2e;}
        .lc-brand-tagline {margin-top:8px;font-family:Georgia,serif;font-style:italic;font-size:14px;color:#263b31;}
        .lc-brand-tagline i {color:#bd8b28;font-style:normal;padding:0 4px;}
        .lc-title-wrap {position:relative;z-index:2;}
        .lc-title-wrap h1 {margin:0;color:#103a2d;font-family:Georgia,'Times New Roman',serif;font-size:clamp(34px,5vw,58px);font-weight:700;line-height:1.1;letter-spacing:-.035em;}
        .lc-ornament {display:flex;align-items:center;justify-content:center;gap:0;width:min(620px,80%);margin:12px auto 14px;color:#b98522;}
        .lc-ornament span {height:1.5px;flex:1;background:linear-gradient(90deg,transparent,#b98522);}
        .lc-ornament span:last-child {background:linear-gradient(90deg,#b98522,transparent);}
        .lc-ornament b {font-size:26px;line-height:1;transform:rotate(45deg);padding:0 10px;font-weight:400;}
        .lc-intro,.lc-course-intro {position:relative;z-index:2;margin:0;color:#30352f;font:italic 21px Georgia,serif;}
        .lc-recipient {position:relative;z-index:2;display:inline-block;margin:10px 0 0;padding:0 18px 8px;color:#172a23;font:700 clamp(29px,4.4vw,48px) Georgia,serif;line-height:1.18;}
        .lc-name-rule {height:2px;max-width:760px;margin:0 auto 17px;background:linear-gradient(90deg,transparent,#c28b22 10%,#c28b22 90%,transparent);position:relative;}
        .lc-name-rule span {position:absolute;left:50%;top:50%;width:12px;height:12px;background:#c28b22;transform:translate(-50%,-50%) rotate(45deg);}
        .lc-course-intro {font-size:19px;}
        .lc-course {position:relative;z-index:2;margin:5px auto 12px;color:#123b2e;font:700 clamp(22px,3vw,34px) Georgia,serif;line-height:1.2;}
        .lc-description {position:relative;z-index:2;margin:0 auto;max-width:800px;color:#30352f;font:italic 18px/1.5 Georgia,serif;}
        .lc-details {position:relative;z-index:2;display:grid;grid-template-columns:1fr 150px 1fr;align-items:center;gap:18px;max-width:850px;margin:26px auto 0;}
        .lc-detail {align-self:center;display:flex;flex-direction:column;align-items:center;color:#151c18;font-family:Georgia,serif;}
        .lc-detail strong {display:block;width:100%;padding-bottom:8px;border-bottom:1.5px solid #bd8b28;font-size:20px;font-weight:700;}
        .lc-detail span {padding-top:8px;font-size:16px;}
        .lc-seal {position:relative;width:145px;height:145px;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 4px 3px rgba(83,54,9,.25));}
        .lc-seal svg {width:100%;height:100%;}
        .lc-seal span {position:absolute;bottom:23px;font:700 9px Georgia,serif;letter-spacing:2px;color:#fff0b7;}
        .lc-footer {position:relative;z-index:2;margin:0 auto;color:#222b25;font-family:Georgia,serif;}
        .lc-footer p {margin:0;font-size:17px;}
        .lc-footer p span {font-weight:700;}
        .lc-footer p strong {color:#a36e13;font-weight:700;letter-spacing:.02em;}
        .lc-footer small {display:block;margin-top:5px;font-size:13px;font-style:italic;color:#4c514a;}
        @media(max-width:640px) {
          .lc-inner {min-height:0;padding:28px 16px 24px;}
          .lc-brand {gap:10px;margin-bottom:22px;}
          .lc-logo-wrap {width:68px;height:68px;}
          .lc-brand-divider {height:58px;}
          .lc-brand-tagline {font-size:10px;}
          .lc-title-wrap h1 {font-size:32px;}
          .lc-intro,.lc-course-intro {font-size:16px;}
          .lc-recipient {font-size:28px;padding-left:0;padding-right:0;}
          .lc-course {font-size:22px;}
          .lc-description {font-size:15px;}
          .lc-desktop-break {display:none;}
          .lc-details {grid-template-columns:1fr 92px 1fr;gap:7px;margin-top:22px;}
          .lc-seal {width:90px;height:90px;}
          .lc-seal span {bottom:14px;font-size:6px;}
          .lc-detail strong {font-size:13px;}
          .lc-detail span {font-size:11px;}
          .lc-footer {margin-top:12px;}
          .lc-footer p {font-size:12px;overflow-wrap:anywhere;}
          .lc-footer small {font-size:10px;}
          .lc-inner:before,.lc-inner:after {width:150px;height:150px;}
          .lc-inner:before {top:-105px;left:-100px;}
          .lc-inner:after {right:-100px;bottom:-110px;}
        }
        @media print {
          @page { size: A4 landscape; margin: 8mm; }
          html,body { background:#fff!important; -webkit-print-color-adjust:exact!important; print-color-adjust:exact!important; }
          body * { visibility:hidden!important; }
          .lc-certificate,.lc-certificate * { visibility:visible!important; }
          .lc-certificate { position:absolute!important;left:0!important;top:0!important;width:100%!important;padding:7px!important;box-shadow:none!important; }
          .lc-inner { min-height:0!important;height:180mm!important;padding:23px 5% 18px!important; }
          .lc-actions,header,footer { display:none!important; }
          .lc-brand { margin-bottom:16px!important; }
          .lc-title-wrap h1 {font-size:46px!important;}
          .lc-details {margin-top:18px!important;}
          .lc-seal {width:125px!important;height:125px!important;}
        }
      `}</style>
    </main>
  );
}
