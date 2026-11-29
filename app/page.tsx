'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import SalkaQrCode from '../components/SalkaQrCode';
import { LEGAL_CONFIG } from '../lib/legalConfig';

interface SubmissionResult {
  id: number;
  category: string;
  severity: string;
  description: string;
  aiAnalyzed: boolean;
}

// ضغط الصورة تلقائياً في المتصفح لتجنب تجاوز حد 4.5MB في Vercel عند التصوير بكاميرا الهاتف
async function compressImageFile(file: File, maxDimension = 1280, quality = 0.8): Promise<File> {
  if (!file.type.startsWith('image/')) return file;

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;

      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const compressed = new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), {
            type: 'image/jpeg',
            lastModified: Date.now(),
          });
          resolve(compressed.size < file.size ? compressed : file);
        },
        'image/jpeg',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export default function CitizenPortalPage() {
  const [category, setCategory] = useState('حفرة في الطريق');
  const [description, setDescription] = useState('');
  const [phone, setPhone] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [locationCoords, setLocationCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [ticketResult, setTicketResult] = useState<SubmissionResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const whatsappDirectUrl = `https://wa.me/${LEGAL_CONFIG.whatsappNumber}?text=${encodeURIComponent(
    'مرحباً سالكة، أريد الإبلاغ عن خطر في الطريق'
  )}`;

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0] || null;
    setErrorMsg(null);
    if (!rawFile) {
      setImageFile(null);
      setImagePreview(null);
      return;
    }

    const optimizedFile = await compressImageFile(rawFile);
    setImageFile(optimizedFile);

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(optimizedFile);
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setErrorMsg('المتصفح لا يدعم تحديد الموقع الجغرافي.');
      return;
    }
    setLocating(true);
    setErrorMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocationCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setLocating(false);
      },
      () => {
        setErrorMsg('تعذر الوصول للموقع، يرجى تفعيل GPS في الهاتف أو كتابة عنوان واضح للمكان.');
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }
    );
  };

  const handleWebSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consentAccepted) {
      setErrorMsg('يرجى الموافقة على سياسة الخصوصية وشروط الاستخدام قبل إرسال البلاغ.');
      return;
    }
    if (!description.trim() && !imageFile) {
      setErrorMsg('يرجى إرفاق صورة للمشكلة أو كتابة وصف مختصر.');
      return;
    }
    if (!locationCoords && description.trim().length < 5) {
      setErrorMsg('يرجى إرفاق موقعك الجغرافي (GPS) أو كتابة عنوان واضح للمكان ليتمكن فريق الصيانة من الوصول إليه.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setTicketResult(null);

    try {
      const formData = new FormData();
      formData.append('category', category);
      formData.append('description', description.trim());
      formData.append('sender', phone.trim() || 'بلاغ بوابة الويب');
      formData.append('consentAccepted', 'true');
      formData.append('consentAcceptedAt', new Date().toISOString());
      if (locationCoords) {
        formData.append('latitude', String(locationCoords.lat));
        formData.append('longitude', String(locationCoords.lng));
      }
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const res = await fetch('/api/public-report', {
        method: 'POST',
        body: formData,
      });

      let data: Record<string, unknown> = {};
      try {
        data = await res.json();
      } catch {
        setErrorMsg(`استجابة غير متوقعة من الخادم (كود ${res.status}).`);
        return;
      }

      if (!res.ok) {
        setErrorMsg(String(data.error || `حدث خطأ أثناء إرسال البلاغ (${res.status}).`));
      } else {
        setTicketResult({
          id: Number(data.id),
          category: String(data.category || category),
          severity: String(data.severity || 'متوسطة'),
          description: String(data.description || ''),
          aiAnalyzed: Boolean(data.aiAnalyzed),
        });
        setDescription('');
        setImageFile(null);
        setImagePreview(null);
      }
    } catch (err) {
      const detail = err instanceof Error ? err.message : '';
      setErrorMsg(`تعذر الاتصال بالخادم، يرجى التأكد من الإنترنت والمحاولة مرة أخرى. ${detail}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div dir="rtl" style={styles.page}>
      <style>{`
        @media (max-width: 560px) {
          .salka-brand-sub { display: none !important; }
          .salka-staff-text { display: none !important; }
        }
      `}</style>

      <header style={styles.topBar}>
        <div style={styles.brand}>
          <span style={styles.brandBadge}>منصة سالكة الذكية 🛣️</span>
          <span className="salka-brand-sub" style={styles.brandSub}>
            بوابة بلاغات المواطنين وتحسين الطرق
          </span>
        </div>
        <Link href="/login" style={styles.staffLink} title="دخول غرفة العمليات">
          <span>🔐</span>
          <span className="salka-staff-text" style={{ marginInlineStart: '6px' }}>
            غرفة العمليات
          </span>
        </Link>
      </header>

      <main style={styles.container}>
        <section style={styles.hero}>
          <h1 style={styles.heroTitle}>شارك في جعل طرقنا أكثر أماناً</h1>
          <p style={styles.heroDesc}>
            أبلغ عن الحفر، كسور المياه، أعمدة الإنارة التالفة، أو المخلفات خلال ثوانٍ عبر واتساب أو برفع صورة مباشرة ليحللها الذكاء الاصطناعي.
          </p>
        </section>

        <div style={styles.grid}>
          {/* بطاقة التبليغ السريع عبر واتساب + كود QR المحلي الفوري */}
          <section style={styles.card}>
            <div style={styles.cardBadgeGreen}>الطريقة الأسرع عبر واتساب</div>
            <h2 style={styles.cardTitle}>📱 التبليغ الفوري عبر واتساب</h2>
            <p style={styles.cardText}>
              امسح كود QR بكاميرا هاتفك أو اضغط على الزر أدناه لإرسال صورة المشكلة وموقعك الجغرافي مباشرة إلى رقم سالكة ({LEGAL_CONFIG.whatsappNumber}):
            </p>

            <div style={styles.qrWrapper}>
              <SalkaQrCode
                value={whatsappDirectUrl}
                size={200}
                alt={`كود QR للتبليغ الفوري عبر واتساب سالكة ${LEGAL_CONFIG.whatsappNumber}`}
              />
              <span style={styles.qrCaption}>امسح الكود لفتح محادثة سالكة فوراً</span>
            </div>

            <p style={styles.waConsentNote}>
              ⚖️ بإرسال البلاغ عبر واتساب فإنك توافق على معالجة بياناتك وفقاً لـ{' '}
              <Link href="/privacy" style={styles.inlineLink}>سياسة الخصوصية</Link> و
              <Link href="/terms" style={styles.inlineLink}>شروط الاستخدام</Link>.
            </p>

            <a
              href={whatsappDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={styles.whatsappBtn}
            >
              💬 افتح واتساب وأرسل البلاغ الآن
            </a>
          </section>

          {/* بطاقة التبليغ المباشر عبر الويب مع رفع الصورة وتحليل AI */}
          <section style={styles.card}>
            <div style={styles.cardBadgeBlue}>مدعوم بالتحليل الذكي للصور (AI)</div>
            <h2 style={styles.cardTitle}>🌐 تسجيل بلاغ إلكتروني مصور</h2>

            {ticketResult && (
              <div style={styles.successBox}>
                <div style={{ fontWeight: 700, marginBottom: '6px' }}>
                  ✅ تم تسجيل بلاغك بنجاح برقم مرجعي #{ticketResult.id}
                </div>
                <div>🔍 <strong>التصنيف:</strong> {ticketResult.category}</div>
                <div>⚠️ <strong>درجة الخطورة:</strong> {ticketResult.severity}</div>
                <div>📝 <strong>التقييم الفني:</strong> {ticketResult.description}</div>
              </div>
            )}

            {errorMsg && <div style={styles.errorBox}>⚠️ {errorMsg}</div>}

            <form onSubmit={handleWebSubmit} style={styles.form}>
              <label style={styles.label}>📷 صورة المشكلة (تُحلل تلقائياً بالذكاء الاصطناعي)</label>
              <label style={styles.uploadBox}>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleImageChange}
                  style={{ display: 'none' }}
                />
                {imagePreview ? (
                  <div style={{ width: '100%', textAlign: 'center' }}>
                    <img src={imagePreview} alt="معاينة البلاغ" style={styles.previewImg} />
                    <span style={{ fontSize: '12px', color: '#38bdf8', display: 'block', marginTop: '6px' }}>
                      اضغط لتغيير الصورة
                    </span>
                  </div>
                ) : (
                  <span>📸 اضغط لالتقاط صورة بالكاميرا أو اختيارها من الهاتف</span>
                )}
              </label>

              <label style={styles.label}>نوع المشكلة المبدئي (في حال عدم رفع صورة)</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={styles.input}
              >
                <option value="حفرة في الطريق">حفرة في الطريق</option>
                <option value="كسر ماسورة مياه">كسر ماسورة مياه</option>
                <option value="عمود إنارة تالف">عمود إنارة تالف</option>
                <option value="تراكم مخلفات">تراكم مخلفات</option>
                <option value="أسلاك كهرباء مكشوفة">أسلاك كهرباء مكشوفة</option>
                <option value="هبوط أرضي">هبوط أرضي</option>
                <option value="أخرى">أخرى</option>
              </select>

              <label style={styles.label}>
                وصف الموقع والمشكلة {locationCoords ? '(اختياري بعد تحديد GPS)' : '(مطلوب إذا لم يُرفق GPS)'}
              </label>
              <textarea
                rows={2}
                placeholder="مثال: حفرة عميقة أمام مدرسة... بجوار شارع..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                style={styles.textarea}
              />

              <label style={styles.label}>رقم الهاتف للمتابعة (اختياري)</label>
              <input
                type="tel"
                dir="ltr"
                placeholder="010XXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                style={styles.input}
              />

              <button
                type="button"
                onClick={handleGetLocation}
                disabled={locating}
                style={styles.gpsBtn}
              >
                {locating
                  ? '⏳ جاري تحديد إحداثيات GPS...'
                  : locationCoords
                  ? `📍 تم التقاط الموقع (${locationCoords.lat.toFixed(4)}, ${locationCoords.lng.toFixed(4)})`
                  : '📍 إرفاق موقعي الجغرافي الحالي (GPS)'}
              </button>

              {/* مربع الموافقة القانونية الإلزامي */}
              <label style={styles.consentBox}>
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  style={styles.checkbox}
                  required
                />
                <span style={styles.consentText}>
                  أوافق على جمع ومعالجة بياناتي الشخصية وموقع وصور البلاغ وفقاً لـ{' '}
                  <Link href="/privacy" style={styles.inlineLink}>
                    سياسة الخصوصية
                  </Link>{' '}
                  و
                  <Link href="/terms" style={styles.inlineLink}>
                    شروط الاستخدام
                  </Link>{' '}
                  الخاصة بمنصة سالكة، وأتعهد بأن الصور تخص البلاغ ولا تنتهك خصوصية الآخرين.
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting || !consentAccepted}
                style={{
                  ...styles.submitBtn,
                  opacity: submitting || !consentAccepted ? 0.55 : 1,
                  cursor: submitting || !consentAccepted ? 'not-allowed' : 'pointer',
                }}
              >
                {submitting ? '⏳ جاري رفع الصورة وتحليلها بالذكاء الاصطناعي...' : '🚀 إرسال وتحليل البلاغ'}
              </button>
            </form>
          </section>
        </div>

        {/* التذييل القانوني وحقوق الملكية الفكرية */}
        <footer style={styles.footer}>
          <div style={styles.footerLinks}>
            <Link href="/privacy" style={styles.footerLink}>
              سياسة الخصوصية (Privacy Policy)
            </Link>
            <span style={{ color: '#475569' }}>•</span>
            <Link href="/terms" style={styles.footerLink}>
              شروط الاستخدام (Terms of Use)
            </Link>
          </div>
          <div style={styles.contactRow}>
            للتواصل وحماية البيانات:{' '}
            <a href={`mailto:${LEGAL_CONFIG.contactEmail}`} style={styles.footerLink}>
              {LEGAL_CONFIG.contactEmail}
            </a>{' '}
            — الإسكندرية
          </div>
          <div style={styles.copyright}>
            <div>© 2026 Salka All Rights Reserved</div>
            <div>جميع الحقوق محفوظة لمنصة سالكة</div>
          </div>
        </footer>
      </main>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    backgroundColor: '#0f172a',
    color: '#f8fafc',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  },
  topBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 18px',
    backgroundColor: '#1e293b',
    borderBottom: '1px solid #334155',
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  brandBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    color: '#34d399',
    border: '1px solid #10b981',
    padding: '4px 11px',
    borderRadius: '999px',
    fontWeight: 700,
    fontSize: '13.5px',
    whiteSpace: 'nowrap',
  },
  brandSub: {
    fontSize: '13px',
    color: '#94a3b8',
  },
  staffLink: {
    display: 'inline-flex',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    color: '#cbd5e1',
    border: '1px solid #475569',
    padding: '6px 11px',
    borderRadius: '8px',
    textDecoration: 'none',
    fontSize: '12.5px',
    fontWeight: 600,
    whiteSpace: 'nowrap',
  },
  container: {
    maxWidth: '1040px',
    margin: '0 auto',
    padding: '28px 18px',
  },
  hero: {
    textAlign: 'center',
    marginBottom: '28px',
  },
  heroTitle: {
    fontSize: '26px',
    fontWeight: 800,
    margin: '0 0 10px 0',
    color: '#f8fafc',
  },
  heroDesc: {
    fontSize: '14.5px',
    color: '#94a3b8',
    maxWidth: '640px',
    margin: '0 auto',
    lineHeight: 1.6,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    gap: '22px',
  },
  card: {
    backgroundColor: '#1e293b',
    border: '1px solid #334155',
    borderRadius: '16px',
    padding: '22px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  cardBadgeGreen: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
    color: '#4ade80',
    padding: '4px 10px',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: 700,
  },
  cardBadgeBlue: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    color: '#38bdf8',
    padding: '4px 10px',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: 700,
  },
  cardTitle: {
    fontSize: '19px',
    fontWeight: 700,
    margin: 0,
  },
  cardText: {
    fontSize: '14px',
    color: '#cbd5e1',
    lineHeight: 1.6,
    margin: 0,
  },
  qrWrapper: {
    backgroundColor: '#ffffff',
    padding: '14px',
    borderRadius: '12px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '8px',
    margin: '4px auto',
    minWidth: '228px',
    minHeight: '248px',
  },
  qrCaption: {
    color: '#0f172a',
    fontSize: '12px',
    fontWeight: 700,
  },
  waConsentNote: {
    fontSize: '12px',
    color: '#94a3b8',
    lineHeight: 1.6,
    margin: 0,
    backgroundColor: '#0f172a',
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #334155',
  },
  whatsappBtn: {
    display: 'block',
    textAlign: 'center',
    backgroundColor: '#16a34a',
    color: '#ffffff',
    textDecoration: 'none',
    padding: '14px',
    borderRadius: '10px',
    fontWeight: 700,
    fontSize: '15px',
    marginTop: 'auto',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  label: {
    fontSize: '13px',
    fontWeight: 600,
    color: '#cbd5e1',
  },
  uploadBox: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0f172a',
    border: '2px dashed #38bdf8',
    borderRadius: '10px',
    padding: '14px',
    color: '#e2e8f0',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
    textAlign: 'center',
  },
  previewImg: {
    maxHeight: '160px',
    borderRadius: '8px',
    objectFit: 'cover',
  },
  input: {
    backgroundColor: '#0f172a',
    color: '#f8fafc',
    border: '1px solid #334155',
    borderRadius: '8px',
    padding: '10px 12px',
    fontSize: '14px',
  },
  textarea: {
    backgroundColor: '#0f172a',
    color: '#f8fafc',
    border: '1px solid #334155',
    borderRadius: '8px',
    padding: '10px 12px',
    fontSize: '14px',
    resize: 'vertical',
  },
  gpsBtn: {
    backgroundColor: '#0f172a',
    color: '#38bdf8',
    border: '1px solid #0284c7',
    borderRadius: '8px',
    padding: '10px',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
    marginTop: '4px',
  },
  consentBox: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    backgroundColor: '#0f172a',
    border: '1px solid #334155',
    borderRadius: '8px',
    padding: '10px 12px',
    marginTop: '4px',
    cursor: 'pointer',
  },
  checkbox: {
    marginTop: '3px',
    width: '17px',
    height: '17px',
    accentColor: '#10b981',
    cursor: 'pointer',
    flexShrink: 0,
  },
  consentText: {
    fontSize: '12.5px',
    color: '#cbd5e1',
    lineHeight: 1.6,
  },
  inlineLink: {
    color: '#38bdf8',
    textDecoration: 'underline',
    fontWeight: 600,
  },
  submitBtn: {
    backgroundColor: '#0284c7',
    color: '#ffffff',
    border: 'none',
    borderRadius: '10px',
    padding: '13px',
    fontSize: '15px',
    fontWeight: 700,
    marginTop: '6px',
  },
  successBox: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    border: '1px solid #10b981',
    color: '#6ee7b7',
    padding: '12px',
    borderRadius: '8px',
    fontSize: '13px',
    lineHeight: 1.6,
  },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid #ef4444',
    color: '#fca5a5',
    padding: '10px 12px',
    borderRadius: '8px',
    fontSize: '13px',
  },
  footer: {
    marginTop: '40px',
    paddingTop: '20px',
    borderTop: '1px solid #334155',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  footerLinks: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '12px',
    flexWrap: 'wrap',
  },
  footerLink: {
    color: '#38bdf8',
    textDecoration: 'none',
    fontSize: '13px',
    fontWeight: 600,
  },
  contactRow: {
    fontSize: '12.5px',
    color: '#cbd5e1',
  },
  copyright: {
    fontSize: '12.5px',
    color: '#94a3b8',
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
  },
};
