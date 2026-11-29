'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export default function PrivacyPolicyPage() {
  const [lang, setLang] = useState<'ar' | 'en'>('ar');

  return (
    <div dir={lang === 'ar' ? 'rtl' : 'ltr'} style={styles.page}>
      <header style={styles.header}>
        <Link href="/" style={styles.backLink}>
          {lang === 'ar' ? '← العودة لبوابة سالكة' : '← Back to Salka Portal'}
        </Link>
        <button
          onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
          style={styles.langBtn}
        >
          {lang === 'ar' ? 'English Version' : 'النسخة العربية'}
        </button>
      </header>

      <main style={styles.container}>
        {lang === 'ar' ? (
          <>
            <h1 style={styles.title}>سياسة الخصوصية — منصة سالكة (Salka)</h1>
            <p style={styles.meta}>تاريخ السريان: 2026 | الإصدار: v1.0 | متوافق مع قانون حماية البيانات الشخصية المصري رقم 151 لسنة 2020</p>

            <section style={styles.section}>
              <h2 style={styles.h2}>1. تعريف المتحكم بالبيانات</h2>
              <p style={styles.p}>
                <strong>منصة سالكة (Salka Smart Hazard Reporting Platform)</strong> هي منصة رقمية ذكية لاستقبال وتصنيف بلاغات مخاطر الطرق والمرافق العامة. للتواصل مع مسؤول حماية البيانات أو الاستفسار عن بياناتك، يرجى مراسلتنا عبر القنوات الرسمية الموضحة بالموقع أو رقم واتساب الرسمي للمنصة.
              </p>
            </section>

            <section style={styles.section}>
              <h2 style={styles.h2}>2. البيانات الشخصية التي نجمعها</h2>
              <ul style={styles.list}>
                <li><strong>بيانات التواصل:</strong> رقم الهاتف (عند الإبلاغ عبر واتساب أو إدخاله اختيارياً عبر الويب).</li>
                <li><strong>البيانات الجغرافية:</strong> إحداثيات الموقع الجغرافي (GPS) واسم المنطقة المرتبطة بالبلاغ.</li>
                <li><strong>محتوى البلاغ:</strong> الصور الفوتوغرافية للمخاطر والوصف النصي المرفق.</li>
                <li><strong>البيانات التقنية:</strong> نوع الجهاز، المتصفح، وسجلات التشغيل والأمان (System Logs).</li>
              </ul>
            </section>

            <section style={styles.section}>
              <h2 style={styles.h2}>3. أغراض جمع ومعالجة البيانات</h2>
              <ul style={styles.list}>
                <li>استقبال بلاغات مخاطر الطرق والمرافق وتوثيقها.</li>
                <li>تحليل الصور وتصنيف نوع الخطر ودرجة خطورته باستخدام تقنيات الذكاء الاصطناعي.</li>
                <li>التواصل مع المبلّغ لإرسال إشعارات استلام البلاغ وتحديثات المعالجة.</li>
                <li>إصدار تقارير وإحصائيات تشغيلية لدعم اتخاذ القرار وتحسين سلامة الطرق.</li>
              </ul>
            </section>

            <section style={styles.section}>
              <h2 style={styles.h2}>4. مشاركة البيانات مع أطراف ثالثة</h2>
              <p style={styles.p}>تلتزم سالكة بعدم بيع بياناتك مطلقاً، وتقتصر المشاركة على الجهات اللازمة لتشغيل الخدمة فقط:</p>
              <ul style={styles.list}>
                <li><strong>الجهات الحكومية والتنفيذية المختصة:</strong> لإحالة البلاغات ومتابعة أعمال الصيانة.</li>
                <li><strong>مزودو البنية التحتية السحابية:</strong> لاستضافة قواعد البيانات وتخزين الصور بأمان (Vercel & Supabase).</li>
                <li><strong>منصة واتساب (Meta Cloud API):</strong> لإرسال واستقبال رسائل البلاغات.</li>
                <li><strong>مزودو خدمات الذكاء الاصطناعي (Google Gemini):</strong> لتحليل صور المخاطر آلياً دون استخدامها لأغراض تسويقية.</li>
              </ul>
            </section>

            <section style={styles.section}>
              <h2 style={styles.h2}>5. فترات الاحتفاظ بالبيانات</h2>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>نوع البيانات</th>
                    <th style={styles.th}>فترة الاحتفاظ</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={styles.td}>بيانات وصور البلاغات التشغيلية</td>
                    <td style={styles.td}>5 سنوات لأغراض التوثيق الهندسي والإحصائي</td>
                  </tr>
                  <tr>
                    <td style={styles.td}>سجلات النظام والتدقيق (Audit & System Logs)</td>
                    <td style={styles.td}>سنة واحدة (12 شهراً)</td>
                  </tr>
                  <tr>
                    <td style={styles.td}>النسخ الاحتياطية (Backups)</td>
                    <td style={styles.td}>90 يوماً</td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section style={styles.section}>
              <h2 style={styles.h2}>6. حقوق المستخدم</h2>
              <p style={styles.p}>وفقاً لقانون حماية البيانات الشخصية المصري، يحق لك:</p>
              <ul style={styles.list}>
                <li>الاطلاع على بياناتك الشخصية المسجلة لدينا والحصول على نسخة منها.</li>
                <li>طلب تصحيح أو تحديث أي بيانات غير دقيقة.</li>
                <li>طلب حذف بياناتك الشخصية متى انتفى الغرض التشغيلي منها.</li>
                <li>الاعتراض على المعالجة أو سحب موافقتك في أي وقت.</li>
              </ul>
            </section>
          </>
        ) : (
          <>
            <h1 style={styles.title}>Privacy Policy — Salka Platform</h1>
            <p style={styles.meta}>Effective Date: 2026 | Version: v1.0 | Compliant with Egyptian Personal Data Protection Law No. 151 of 2020</p>

            <section style={styles.section}>
              <h2 style={styles.h2}>1. Data Controller</h2>
              <p style={styles.p}>
                <strong>Salka Smart Hazard Reporting Platform</strong> operates as a digital civic operations platform for receiving and classifying road and public utility hazard reports.
              </p>
            </section>

            <section style={styles.section}>
              <h2 style={styles.h2}>2. Personal Data We Collect</h2>
              <ul style={styles.list}>
                <li><strong>Contact Information:</strong> Phone number (submitted via WhatsApp or voluntarily on the web portal).</li>
                <li><strong>Geolocation Data:</strong> GPS coordinates and district/location metadata attached to hazard reports.</li>
                <li><strong>Report Content:</strong> Photographs of hazards and accompanying text descriptions.</li>
                <li><strong>Technical Data:</strong> Device type, browser metadata, and security/usage logs.</li>
              </ul>
            </section>

            <section style={styles.section}>
              <h2 style={styles.h2}>3. Purpose of Processing</h2>
              <ul style={styles.list}>
                <li>Receiving, logging, and triaging public road and infrastructure hazard reports.</li>
                <li>Automated AI vision classification and severity assessment.</li>
                <li>Sending ticket confirmations and status updates to the reporting citizen.</li>
                <li>Generating operational analytics to improve urban safety and service quality.</li>
              </ul>
            </section>

            <section style={styles.section}>
              <h2 style={styles.h2}>4. Data Sharing & Processors</h2>
              <ul style={styles.list}>
                <li><strong>Competent Municipal & Government Authorities:</strong> For field dispatch and physical remediation.</li>
                <li><strong>Cloud Infrastructure Providers (Supabase & Vercel):</strong> For encrypted database and media hosting.</li>
                <li><strong>WhatsApp Business Platform (Meta Cloud API):</strong> For citizen messaging intake and notifications.</li>
                <li><strong>AI Vision Services (Google Gemini API):</strong> Strictly for automated hazard image analysis.</li>
              </ul>
            </section>

            <section style={styles.section}>
              <h2 style={styles.h2}>5. Data Retention Schedule</h2>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Data Category</th>
                    <th style={styles.th}>Retention Period</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={styles.td}>Hazard Reports & Evidence Media</td>
                    <td style={styles.td}>5 Years</td>
                  </tr>
                  <tr>
                    <td style={styles.td}>System & Audit Logs</td>
                    <td style={styles.td}>1 Year</td>
                  </tr>
                  <tr>
                    <td style={styles.td}>Automated Backups</td>
                    <td style={styles.td}>90 Days</td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section style={styles.section}>
              <h2 style={styles.h2}>6. Your Rights</h2>
              <p style={styles.p}>
                You retain the right to access, rectify, erase, object to processing, or withdraw your consent regarding your personal data at any time.
              </p>
            </section>
          </>
        )}

        <footer style={styles.footer}>
          © 2026 Salka All Rights Reserved | جميع الحقوق محفوظة لمنصة سالكة
        </footer>
      </main>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { minHeight: '100vh', backgroundColor: '#0f172a', color: '#f8fafc', fontFamily: 'system-ui, sans-serif' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px', backgroundColor: '#1e293b', borderBottom: '1px solid #334155' },
  backLink: { color: '#38bdf8', textDecoration: 'none', fontWeight: 600, fontSize: '14px' },
  langBtn: { backgroundColor: '#0284c7', color: '#fff', border: 'none', padding: '8px 14px', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '13px' },
  container: { maxWidth: '860px', margin: '0 auto', padding: '32px 20px' },
  title: { fontSize: '26px', fontWeight: 800, marginBottom: '8px', color: '#34d399' },
  meta: { fontSize: '13px', color: '#94a3b8', marginBottom: '28px' },
  section: { backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '12px', padding: '20px', marginBottom: '18px' },
  h2: { fontSize: '18px', fontWeight: 700, marginTop: 0, marginBottom: '10px', color: '#f8fafc' },
  p: { fontSize: '14px', lineHeight: 1.7, color: '#cbd5e1', margin: 0 },
  list: { fontSize: '14px', lineHeight: 1.8, color: '#cbd5e1', paddingInlineStart: '20px', margin: 0 },
  table: { width: '100%', borderCollapse: 'collapse', marginTop: '8px', fontSize: '14px' },
  th: { textAlign: 'inherit', padding: '10px', backgroundColor: '#0f172a', border: '1px solid #334155', color: '#34d399' },
  td: { padding: '10px', border: '1px solid #334155', color: '#cbd5e1' },
  footer: { textAlign: 'center', marginTop: '32px', paddingTop: '16px', borderTop: '1px solid #334155', fontSize: '13px', color: '#94a3b8' },
};
