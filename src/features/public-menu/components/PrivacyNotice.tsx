import Link from 'next/link';
import type { Locale } from '@/i18n/config';

const content = {
  en: {
    title: 'Privacy notice',
    updated: 'Last updated 13 December 2026',
    back: 'Back',
    sections: [
      ['What we collect', 'When you view our menu we count anonymous events: which branch menu was opened, which categories and dishes were viewed, offer and banner views, the language you chose and a general device type (phone, tablet or computer).'],
      ['What we don’t collect', 'We don’t ask for your name, phone number or email, we don’t set tracking cookies, and we don’t store your IP address with these events.'],
      ['Why', 'To understand which dishes and offers guests look at, so we can improve the menu at each branch.'],
      ['How long', 'Anonymous events are kept for up to 13 months and then deleted.'],
      ['Contact', 'Questions about this notice? Ask our team at any branch.'],
    ],
  },
  ar: {
    title: 'إشعار الخصوصية',
    updated: 'آخر تحديث ١٣ ديسمبر ٢٠٢٦',
    back: 'رجوع',
    sections: [
      ['ما الذي نجمعه', 'عند تصفح قائمتنا نحصي أحداثًا مجهولة الهوية: قائمة الفرع التي فُتحت، والأقسام والأطباق التي شوهدت، ومشاهدات العروض واللافتات، واللغة المختارة، ونوع الجهاز بشكل عام (هاتف أو جهاز لوحي أو حاسوب).'],
      ['ما لا نجمعه', 'لا نطلب اسمك أو رقم هاتفك أو بريدك الإلكتروني، ولا نستخدم ملفات تعريف الارتباط للتتبع، ولا نخزن عنوان IP مع هذه الأحداث.'],
      ['لماذا', 'لنعرف الأطباق والعروض التي يهتم بها الضيوف، فنحسّن القائمة في كل فرع.'],
      ['المدة', 'نحتفظ بالأحداث المجهولة لمدة أقصاها ١٣ شهرًا ثم نحذفها.'],
      ['التواصل', 'لديك أسئلة حول هذا الإشعار؟ اسأل فريقنا في أي فرع.'],
    ],
  },
} as const;

export function PrivacyNotice({ locale }: { locale: Locale }) {
  const c = content[locale];
  return (
    <main id="menu" className="mx-auto max-w-2xl px-5 py-12">
      <Link href={locale === 'ar' ? '/ar' : '/'} className="text-brand underline underline-offset-4">{c.back}</Link>
      <h1 className="mt-6 text-[34px]">{c.title}</h1>
      <p className="mt-1 text-muted">{c.updated}</p>
      <div className="mt-8 space-y-6">
        {c.sections.map(([h, p]) => (
          <section key={h}>
            <h2 className="text-[22px]">{h}</h2>
            <p className="mt-1 max-w-[65ch] leading-relaxed">{p}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
