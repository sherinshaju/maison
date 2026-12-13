// Builds test/fixtures/menu-fixture.json from the seed's own menu data, in the exact shape
// public_branch_menu returns. Used by tests and by MENU_FIXTURES=1 in development only.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const seed = readFileSync(path.join(root, 'supabase', 'seed.sql'), 'utf8');
const menu = JSON.parse(seed.match(/\$json\$([\s\S]*?)\$json\$/)[1]);
const photos = [
  ['https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/Latte_art_on_cappuccino_%28Unsplash%29.jpg/1280px-Latte_art_on_cappuccino_%28Unsplash%29.jpg', 'Cappuccino with rosetta latte art', 1780, 1000],
  ['https://upload.wikimedia.org/wikipedia/commons/thumb/c/ce/Making_a_latte_%28Unsplash%29.jpg/1280px-Making_a_latte_%28Unsplash%29.jpg', 'Milk poured into a latte', 1500, 1000],
  ['https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Nathan_Dumlao_2017-05-27_%28Unsplash%29.jpg/1280px-Nathan_Dumlao_2017-05-27_%28Unsplash%29.jpg', 'Espresso poured into a white cup', 1000, 1500],
  ['https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Karl_chor_2015-03-13_%28Unsplash%29.jpg/1280px-Karl_chor_2015-03-13_%28Unsplash%29.jpg', 'Black coffee on a terrace table', 1510, 1000],
  ['https://upload.wikimedia.org/wikipedia/commons/thumb/9/90/Close-up_of_Woman_Holding_Coffee_Cup_at_Cafe_%2828217840617%29.jpg/1280px-Close-up_of_Woman_Holding_Coffee_Cup_at_Cafe_%2828217840617%29.jpg', 'Flat white with latte art', 1500, 1000],
  ['https://upload.wikimedia.org/wikipedia/commons/thumb/c/c6/Latte_art_3.jpg/1280px-Latte_art_3.jpg', 'Spanish latte being poured', 1500, 1000],
];
const media = (i, [url, alt, w, h]) => ({ id: `m${i}`, type: 'image', path: null, url, width: w, height: h, alt_en: alt, alt_ar: alt, poster: null });
const banner = (id, url, w, h, en, ar, sub_en, sub_ar) => ({ id, url, w, h, en, ar, sub_en, sub_ar });

function build(locale) {
  const ar = locale === 'ar';
  const categories = [];
  const products = [];
  menu.forEach((c, ci) => {
    const cid = `c${ci + 1}`;
    categories.push({ id: cid, icon: c.icon, name: ar ? c.ar : c.en, description: null, media: null });
    c.items.forEach((p, pi) => {
      products.push({
        id: `p-${p[0]}`, slug: p[0], category_id: cid, name: ar ? p[2] : p[1],
        short_description: ar ? p[4] : p[3], description: ar ? p[4] : p[3],
        price: p[0] === 'cappuccino' ? 24 : p[0] === 'latte' ? 25 : p[5],
        is_available: p[0] !== 'kunafa', is_featured: p[8], labels: p[7], allergens: p[6],
        media: p.length > 9 ? [media(p[9], photos[p[9] - 1])] : [],
      });
    });
  });
  const banners = [
    banner('b1', 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/Cappuccinos_and_cake_%28Unsplash%29.jpg/1280px-Cappuccinos_and_cake_%28Unsplash%29.jpg', 1500, 1000,
      'The Art of the Blend', 'فن المزج', 'Coffee, pastry and time well spent', 'قهوة ومعجنات ووقت يستحق'),
    banner('b2', 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Breakfast_on_a_table_%28Unsplash%29.jpg/1280px-Breakfast_on_a_table_%28Unsplash%29.jpg', 1000, 1500,
      'Morning ritual', 'طقوس الصباح', 'Fresh croissants from 7 am', 'كرواسون طازج من السابعة صباحًا'),
  ].map((b) => ({ id: b.id, click_url: null, title: ar ? b.ar : b.en, headline: ar ? b.ar : b.en, subline: ar ? b.sub_ar : b.sub_en,
    cta_label: null, media: { id: `${b.id}m`, type: 'image', path: null, url: b.url, width: b.w, height: b.h, alt_en: b.en, alt_ar: b.ar, poster: null } }));
  const offers = [
    { id: 'o1', type: 'festive', custom_type_label: null, end_at: '2027-01-12T20:00:00Z',
      title: ar ? 'أطباق الموسم' : 'Festive Specials',
      short_description: ar ? 'مشروبات وحلويات موسمية لفترة محدودة' : 'Seasonal drinks and desserts, for a limited time',
      description: ar ? 'عادت الشوكولاتة الساخنة ولاتيه الزعفران لهذا الموسم.' : 'Our festive hot chocolate and saffron latte are back for the season.',
      terms: ar ? 'حتى نفاد الكمية. متوفر في جميع الفروع.' : 'While stocks last. Available at all branches.', media: null,
      product_ids: ['p-festive-hot-chocolate', 'p-saffron-latte'] },
    { id: 'o2', type: 'bogo', custom_type_label: null, end_at: null,
      title: ar ? 'اشترِ واحدًا واحصل على الثاني: القهوة المثلجة' : 'Buy one, get one: iced coffees',
      short_description: ar ? 'أيام الأسبوع من ٢ إلى ٥ مساءً' : 'Weekdays 2–5 pm', description: null,
      terms: ar ? 'نفس المشروب ونفس الحجم. لا يمكن دمجه مع عروض أخرى.' : 'Same drink, same size. Cannot be combined with other offers.',
      media: null, product_ids: [] },
  ];
  const labelNames = { vegetarian: ['Vegetarian', 'نباتي', 'leaf'], vegan: ['Vegan', 'نباتي صرف', 'sprout'],
    gluten_free: ['Gluten-free', 'خالٍ من الغلوتين', 'wheat-off'], contains_nuts: ['Contains nuts', 'يحتوي على مكسرات', 'nut'],
    spicy: ['Spicy', 'حار', 'flame'], signature: ['Signature', 'طبق مميز', 'sparkles'] };
  const allergenNames = { gluten: ['Gluten', 'الغلوتين'], milk: ['Milk', 'الحليب'], eggs: ['Eggs', 'البيض'], tree_nuts: ['Tree nuts', 'المكسرات'],
    sesame: ['Sesame', 'السمسم'], fish: ['Fish', 'السمك'], mustard: ['Mustard', 'الخردل'] };
  return {
    locale,
    branch: { id: 'branch-bas', slug: 'bas-mall', code: 'BAS', name: ar ? 'باس مول' : 'BAS Mall', address: ar ? 'أبوظبي' : 'Abu Dhabi',
      opening_hours: ar ? 'يوميًا ٧:٠٠ صباحًا – ١١:٠٠ مساءً' : 'Daily 7:00 am – 11:00 pm', phone: '+97125550100', email: null,
      maps_url: 'https://www.google.com/maps/search/?api=1&query=Maison+Samira+Maatouk+BAS+Mall',
      review_url: 'https://www.google.com/maps/search/?api=1&query=Maison+Samira+Maatouk+BAS+Mall' },
    settings: { show_price_decimals: false, show_sold_out: true },
    banners, offers, categories, products,
    labels: Object.fromEntries(Object.entries(labelNames).map(([k, v]) => [k, { name: ar ? v[1] : v[0], icon: v[2] }])),
    allergens: Object.fromEntries(Object.entries(allergenNames).map(([k, v]) => [k, ar ? v[1] : v[0]])),
    next_change: null,
  };
}

mkdirSync(path.join(root, 'test', 'fixtures'), { recursive: true });
writeFileSync(path.join(root, 'test', 'fixtures', 'menu-fixture.json'), JSON.stringify({ en: build('en'), ar: build('ar') }, null, 1));
console.log('test/fixtures/menu-fixture.json written');
