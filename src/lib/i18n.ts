import { STITCH_URDU_DICT } from './stitchUrduDict';

const EXTRA_URDU: Record<string, string> = {
  'The Inspire Business Academy — Sadiqabad': 'دی انسپائر بزنس اکیڈمی — صادق آباد',
  'Batch 1 — Girls': 'بیچ 1 — گرلز',
  'Batch 2 — Boys': 'بیچ 2 — بوائز',
  'Batch 3 — Girls': 'بیچ 3 — گرلز',
  'Batch 4 — Boys': 'بیچ 4 — بوائز',
  'Explore Courses': 'کورسز دیکھیں',
  'Student Login': 'طلبہ لاگ ان',
  'Admin Portal': 'ایڈمن پورٹل',
  'Sign Out': 'لاگ آؤٹ',
  'Install App': 'ایپ انسٹال کریں',
  'Offline Mode — Live actions disabled until reconnected.': 'آف لائن موڈ — کنکشن بحال ہونے تک لائیو کارروائیاں غیر فعال ہیں۔',
  'Class Schedule Mode (Preview)': 'کلاس شیڈول موڈ (پیش نظارہ)',
  'Live PKT Clock': 'لائیو PKT گھڑی',
  'Batch 1 Typing Open': 'بیچ 1 ٹائپنگ کھلی ہے',
  'Batch 1 Typing Late (Locked)': 'بیچ 1 ٹائپنگ دیر (لاک)',
  'Batch 1 Daily Test Open': 'بیچ 1 روزانہ ٹیسٹ کھلا ہے',
  'Batch 4 Maghrib Prayer': 'بیچ 4 نمازِ مغرب',
  'Post-7:00 PM Keys Released': 'شام 7:00 کے بعد جوابی کلید جاری',
  'Verify Certificate': 'سرٹیفکیٹ کی تصدیق کریں',
  'App Install & Offline': 'ایپ انسٹال اور آف لائن',
  'Approve & Apply': 'منظور کریں اور لاگو کریں',
  'Reject Proposal': 'تجویز مسترد کریں',
  'Download Official PDF': 'آفیشل پی ڈی ایف ڈاؤن لوڈ کریں',
  'Open WhatsApp Chat': 'واٹس ایپ چیٹ کھولیں',
  'Copy Message Text': 'پیغام کا متن کاپی کریں',
  'Copy Campus Address': 'کیمپس کا پتہ کاپی کریں',
  'Copied!': 'کاپی ہو گیا!',
  'Copy Guide Link': 'گائیڈ لنک کاپی کریں',
  'MS Office Module *': 'ایم ایس آفس ماڈیول *',
  'Show': 'دکھائیں',
  'Hide': 'چھپائیں',
  'Update Available — Reload App': 'نیا ورژن دستیاب ہے — ایپ ری لوڈ کریں',
  'Reload': 'ری لوڈ کریں',
  'Check Connection & Retry': 'کنکشن چیک کریں اور دوبارہ کوشش کریں',
  'Academy Closed (Weekend / Declared Holiday)': 'اکیڈمی بند ہے (ہفتہ وار تعطیل / اعلان کردہ چھٹی)',
  'Syllabus Roadmap': 'نصاب کا روڈ میپ',
  'Sources & Resources': 'ذرائع اور تعلیمی مواد',
  'Announcements': 'اعلانات',
  'Lecture Archive': 'لیکچر آرکائیو',
  'Copy Verification Link': 'تصدیقی لنک کاپی کریں',
  'Download Official Certificate PDF': 'آفیشل سرٹیفکیٹ پی ڈی ایف ڈاؤن لوڈ کریں',
  'Edit Student': 'طالب علم میں ترمیم کریں',
  'Save Changes': 'تبدیلیاں محفوظ کریں',
  'Void Transaction': 'رسید منسوخ کریں',
  'Revoke Certificate': 'سرٹیفکیٹ منسوخ کریں',
  'Mark All Present': 'سب کو حاضر نشان زد کریں',
  'Preview Impact': 'اثر کا پیش نظارہ',
  'Apply Retroactive Edit': 'ترمیم لاگو کریں',
  'Batch Admin Provisioning': 'بیچ ایڈمن انتظام',
  'Spotlights / Hall of Fame': 'نمایاں طلبہ / ہال آف فیم',
  'Blog & Site Settings': 'بلاگ اور ویب سائٹ ترتیبات',
  'Practice Estimate Only:': 'صرف مشق کا اندازہ:',
  'Public typing practice is separate from official student Category B sessions and does not affect rankings.':
    'عوامی ٹائپنگ مشق طلبہ کے سرکاری کیٹیگری بی سیشن سے الگ ہے اور رینکنگ پر اثر انداز نہیں ہوتی۔',
  'Visual Keyboard & Home-Row Guide': 'بصری کی بورڈ اور ہوم رو گائیڈ',
  'Completed! Practice Summary': 'مکمل! مشق کا خلاصہ',
};

export type Lang = 'en' | 'ur';

export function translateString(en: string, lang: Lang, urOverride?: string): string {
  if (lang === 'en') return en;
  if (urOverride) return urOverride;
  const trimmed = en.replace(/\s+/g, ' ').trim();
  return EXTRA_URDU[trimmed] ?? STITCH_URDU_DICT[trimmed] ?? en;
}
