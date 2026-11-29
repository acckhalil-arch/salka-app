import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { LEGAL_CONFIG } from '../../../lib/legalConfig';

export const dynamic = 'force-dynamic';

const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
const supabaseServiceKey = (
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  ''
).trim();
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();
const BUCKET_NAME = 'hazard-images';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface HazardAnalysis {
  category: string;
  severity: string;
  description: string;
}

async function analyzeWithGemini(
  imageBuffer: Buffer,
  mimeType: string
): Promise<HazardAnalysis | null> {
  if (!GEMINI_API_KEY) return null;

  const base64Image = imageBuffer.toString('base64');
  const prompt = `أنت خبير هندسي وميداني لتحليل بلاغات مخاطر الطرق والمرافق العامة.
افحص هذه الصورة بدقة وأرجع النتيجة بصيغة JSON فقط بهذا الشكل الدقيق دون أي نص إضافي:
{
  "category": "اختر التصنيف الأنسب من: حفرة في الطريق، كسر ماسورة مياه، عمود إنارة تالف، تراكم مخلفات، أسلاك كهرباء مكشوفة، هبوط أرضي، أخرى",
  "severity": "اختر درجة الخطورة من: منخفضة، متوسطة، عالية، حرجة",
  "description": "وصف فني مختصر ودقيق باللغة العربية في جملة واحدة لما يظهر في الصورة"
}`;

  const models = [
    'gemini-3-flash-preview',
    'gemini-3.1-flash-lite-preview',
    'gemini-flash-latest',
  ];

  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  { inline_data: { mime_type: mimeType, data: base64Image } },
                ],
              },
            ],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );

      if (!res.ok) continue;
      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) continue;

      const cleanJson = rawText.replace(/```json|```/g, '').trim();
      return JSON.parse(cleanJson) as HazardAnalysis;
    } catch {
      continue;
    }
  }

  return null;
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const fallbackCategory = String(formData.get('category') || 'أخرى');
    const userDescription = String(formData.get('description') || '').trim();
    const sender = String(formData.get('sender') || 'بلاغ بوابة الويب').trim();
    const consentAccepted = formData.get('consentAccepted') === 'true';
    const consentAcceptedAt = String(formData.get('consentAcceptedAt') || new Date().toISOString());
    const latRaw = formData.get('latitude');
    const lngRaw = formData.get('longitude');
    const imageFile = formData.get('image') as File | null;

    if (!consentAccepted) {
      return NextResponse.json(
        { error: 'يجب الموافقة على سياسة الخصوصية وشروط الاستخدام قبل الإرسال' },
        { status: 400 }
      );
    }

    if (!userDescription && !imageFile) {
      return NextResponse.json({ error: 'يرجى إرفاق صورة أو وصف للبلاغ' }, { status: 400 });
    }

    const latitude = latRaw !== null && latRaw !== '' ? Number(latRaw) : null;
    const longitude = lngRaw !== null && lngRaw !== '' ? Number(lngRaw) : null;

    let imageUrl: string | null = null;
    let aiResult: HazardAnalysis | null = null;

    if (imageFile && imageFile.size > 0) {
      const arrayBuffer = await imageFile.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const mimeType = imageFile.type || 'image/jpeg';
      const ext = mimeType.split('/')[1]?.split(';')[0] || 'jpg';
      const filePath = `web_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;

      const [uploadRes, geminiRes] = await Promise.all([
        supabase.storage.from(BUCKET_NAME).upload(filePath, buffer, {
          contentType: mimeType,
          upsert: true,
        }),
        analyzeWithGemini(buffer, mimeType),
      ]);

      if (!uploadRes.error) {
        const { data: pub } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);
        imageUrl = pub?.publicUrl || null;
      }
      aiResult = geminiRes;
    }

    const finalCategory = aiResult?.category || fallbackCategory;
    const finalSeverity = aiResult?.severity || 'متوسطة';
    const finalDescription = aiResult?.description
      ? userDescription
        ? `${aiResult.description} — (${userDescription})`
        : aiResult.description
      : userDescription || 'بلاغ مصور عبر بوابة الويب';

    const { data, error } = await supabase
      .from('hazards')
      .insert({
        sender,
        message: userDescription || 'بلاغ مصور عبر بوابة الويب',
        image_url: imageUrl,
        media_status: imageUrl ? 'uploaded' : 'none',
        hazard_category: finalCategory,
        severity: finalSeverity,
        ai_description: finalDescription,
        latitude: Number.isFinite(latitude) ? latitude : null,
        longitude: Number.isFinite(longitude) ? longitude : null,
        status: 'جديد',
        consent_accepted: true,
        consent_accepted_at: consentAcceptedAt,
        policy_version: LEGAL_CONFIG.policyVersion,
      })
      .select('id')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      {
        id: data.id,
        category: finalCategory,
        severity: finalSeverity,
        description: finalDescription,
        aiAnalyzed: Boolean(aiResult),
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: 'حدث خطأ أثناء معالجة البلاغ' }, { status: 500 });
  }
}
