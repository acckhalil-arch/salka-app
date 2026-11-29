import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
const supabaseServiceKey = (
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  ''
).trim();

const supabase = createClient(supabaseUrl, supabaseServiceKey);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { category, description, sender, latitude, longitude } = body;

    if (!description || typeof description !== 'string') {
      return NextResponse.json({ error: 'وصف البلاغ مطلوب' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('hazards')
      .insert({
        sender: sender || 'بلاغ بوابة الويب',
        message: description,
        hazard_category: category || 'أخرى',
        severity: 'متوسطة',
        ai_description: description,
        latitude: typeof latitude === 'number' ? latitude : null,
        longitude: typeof longitude === 'number' ? longitude : null,
        status: 'جديد',
      })
      .select('id')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ id: data.id, status: 'created' }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'خطأ في معالجة الطلب' }, { status: 500 });
  }
}
