-- MSM QR Menu — seed: roles, permissions, labels, allergens, 7 branches, demo menu, promotions.
-- Demo content only. Branch details, product data and ALL Arabic text must be confirmed by MSM
-- before launch ([AR-REVIEW]). Photos: CC0 (Wikimedia Commons) stand-ins until MSM supplies its own.

-- ---------- permissions + roles (architecture plan §9) ----------
insert into public.permissions (key, label, group_name, sort_order) values
  ('products.manage', 'Manage products', 'Menu', 10), ('categories.manage', 'Manage categories', 'Menu', 11),
  ('media.manage', 'Manage media library', 'Menu', 12), ('pricing.edit_default', 'Change default prices', 'Pricing', 20),
  ('pricing.edit_branch', 'Change branch prices', 'Pricing', 21), ('availability.edit', 'Mark sold out / available', 'Pricing', 22),
  ('offers.manage_global', 'Manage all offers', 'Promotions', 30), ('offers.manage_branch', 'Manage branch offers', 'Promotions', 31),
  ('banners.manage_global', 'Manage all banners', 'Promotions', 32), ('banners.manage_branch', 'Manage branch banners', 'Promotions', 33),
  ('branches.manage', 'Manage branches', 'Branches', 40), ('branches.edit_contact', 'Edit branch contact and review link', 'Branches', 41),
  ('qr.view', 'View and download QR codes', 'Branches', 41), ('qr.manage', 'Manage QR codes', 'Branches', 42), ('analytics.view_all', 'View all analytics', 'Insights', 50),
  ('analytics.view_branch', 'View branch analytics', 'Insights', 51), ('audit.view', 'View audit log', 'Insights', 52),
  ('users.manage', 'Manage users and roles', 'Admin', 60), ('settings.manage', 'Manage settings', 'Admin', 61)
on conflict (key) do update set label = excluded.label, group_name = excluded.group_name, sort_order = excluded.sort_order;

insert into public.roles (key, name, scope, description, is_system) values
  ('super_admin', 'Super Admin', 'global', 'Full access to every branch and setting', true),
  ('menu_manager', 'Menu Manager', 'global', 'Central menu, media and promotions', true),
  ('branch_manager', 'Branch Manager', 'branch', 'Their branches: availability, local prices and promotions', true),
  ('staff', 'Staff', 'branch', 'Mark items sold out or available', true)
on conflict (key) do nothing;

insert into public.role_permissions (role_id, permission_key)
select r.id, p.key from public.roles r cross join public.permissions p where r.key = 'super_admin'
on conflict do nothing;

insert into public.role_permissions (role_id, permission_key)
select r.id, k from public.roles r, unnest(case r.key
  when 'menu_manager' then array['products.manage', 'categories.manage', 'media.manage', 'pricing.edit_default',
    'pricing.edit_branch', 'availability.edit', 'offers.manage_global', 'offers.manage_branch', 'banners.manage_global',
    'banners.manage_branch', 'analytics.view_all', 'analytics.view_branch', 'audit.view', 'qr.view']
  when 'branch_manager' then array['pricing.edit_branch', 'availability.edit', 'offers.manage_branch',
    'banners.manage_branch', 'branches.edit_contact', 'analytics.view_branch', 'qr.view']
  when 'staff' then array['availability.edit']
  else array[]::text[] end) k
where r.key in ('menu_manager', 'branch_manager', 'staff')
on conflict do nothing;

-- ---------- dietary labels + allergens ----------
insert into public.dietary_labels (key, name_en, name_ar, icon, display_order) values
  ('vegetarian', 'Vegetarian', 'نباتي', 'leaf', 1), ('vegan', 'Vegan', 'نباتي صرف', 'sprout', 2),
  ('gluten_free', 'Gluten-free', 'خالٍ من الغلوتين', 'wheat-off', 3), ('contains_nuts', 'Contains nuts', 'يحتوي على مكسرات', 'nut', 4),
  ('spicy', 'Spicy', 'حار', 'flame', 5), ('signature', 'Signature', 'طبق مميز', 'sparkles', 6)
on conflict (key) do nothing;

insert into public.allergens (key, name_en, name_ar, display_order) values
  ('gluten', 'Gluten', 'الغلوتين', 1), ('milk', 'Milk', 'الحليب', 2), ('eggs', 'Eggs', 'البيض', 3),
  ('tree_nuts', 'Tree nuts', 'المكسرات', 4), ('peanuts', 'Peanuts', 'الفول السوداني', 5), ('sesame', 'Sesame', 'السمسم', 6),
  ('soy', 'Soy', 'الصويا', 7), ('fish', 'Fish', 'السمك', 8), ('crustaceans', 'Crustaceans', 'القشريات', 9),
  ('molluscs', 'Molluscs', 'الرخويات', 10), ('celery', 'Celery', 'الكرفس', 11), ('mustard', 'Mustard', 'الخردل', 12),
  ('sulphites', 'Sulphites', 'الكبريتيت', 13), ('lupin', 'Lupin', 'الترمس', 14)
on conflict (key) do nothing;

-- ---------- branches (names from MSM's dashboard reference; contact details to confirm) ----------
do $$
declare r record; bid uuid;
begin
  for r in select * from (values
    ('galleria-mall', 'GAL', 1, 'Galleria Mall', 'غاليريا مول', 'Al Maryah Island, Abu Dhabi', 'جزيرة المارية، أبوظبي'),
    ('bas-mall', 'BAS', 2, 'BAS Mall', 'باس مول', 'Abu Dhabi', 'أبوظبي'),
    ('reem-hospital', 'RHA', 3, 'Reem Hospital', 'مستشفى ريم', 'Al Reem Island, Abu Dhabi', 'جزيرة الريم، أبوظبي'),
    ('bawabat-al-sharq', 'BAW', 4, 'Bawabat Al Sharq Mall', 'بوابة الشرق مول', 'Baniyas, Abu Dhabi', 'بني ياس، أبوظبي'),
    ('zayed-airport', 'AUH', 5, 'Zayed International Airport', 'مطار زايد الدولي', 'Terminal A, Abu Dhabi', 'المبنى A، أبوظبي'),
    ('ssmc', 'SSM', 6, 'Sheikh Shakhbout Medical City', 'مدينة الشيخ شخبوط الطبية', 'Al Mafraq, Abu Dhabi', 'المفرق، أبوظبي'),
    ('khalidiya', 'KHA', 7, 'Khalidiya', 'الخالدية', 'Al Khalidiya, Abu Dhabi', 'الخالدية، أبوظبي')
  ) v(slug, code, ord, name_en, name_ar, addr_en, addr_ar) loop
    insert into public.branches (slug, code, display_order, google_maps_url, google_review_url)
    values (r.slug, r.code, r.ord,
      'https://www.google.com/maps/search/?api=1&query=' || replace('Maison Samira Maatouk ' || r.name_en, ' ', '+'),
      'https://www.google.com/maps/search/?api=1&query=' || replace('Maison Samira Maatouk ' || r.name_en, ' ', '+'))
    on conflict (slug) do nothing returning id into bid;
    if bid is not null then
      insert into public.branch_translations (branch_id, locale, name, address, opening_hours) values
        (bid, 'en', r.name_en, r.addr_en, 'Daily 7:00 am – 11:00 pm'),
        (bid, 'ar', r.name_ar, r.addr_ar, 'يوميًا ٧:٠٠ صباحًا – ١١:٠٠ مساءً');
    end if;
  end loop;
end $$;

-- ---------- demo media (CC0) ----------
insert into public.media (source_url, media_type, mime_type, width, height, alt_en, alt_ar, tags) values
  ('https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/Latte_art_on_cappuccino_%28Unsplash%29.jpg/1280px-Latte_art_on_cappuccino_%28Unsplash%29.jpg', 'image', 'image/jpeg', 1780, 1000, 'Cappuccino with rosetta latte art', 'كابتشينو برسمة الحليب', '{coffee,demo}'),
  ('https://upload.wikimedia.org/wikipedia/commons/thumb/c/ce/Making_a_latte_%28Unsplash%29.jpg/1280px-Making_a_latte_%28Unsplash%29.jpg', 'image', 'image/jpeg', 1500, 1000, 'Milk poured into a latte', 'سكب الحليب في اللاتيه', '{coffee,demo}'),
  ('https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Nathan_Dumlao_2017-05-27_%28Unsplash%29.jpg/1280px-Nathan_Dumlao_2017-05-27_%28Unsplash%29.jpg', 'image', 'image/jpeg', 1000, 1500, 'Espresso poured into a white cup', 'إسبريسو في فنجان أبيض', '{coffee,demo}'),
  ('https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Karl_chor_2015-03-13_%28Unsplash%29.jpg/1280px-Karl_chor_2015-03-13_%28Unsplash%29.jpg', 'image', 'image/jpeg', 1510, 1000, 'Black coffee on a terrace table', 'قهوة سوداء على طاولة', '{coffee,demo}'),
  ('https://upload.wikimedia.org/wikipedia/commons/thumb/9/90/Close-up_of_Woman_Holding_Coffee_Cup_at_Cafe_%2828217840617%29.jpg/1280px-Close-up_of_Woman_Holding_Coffee_Cup_at_Cafe_%2828217840617%29.jpg', 'image', 'image/jpeg', 1500, 1000, 'Flat white with latte art', 'فلات وايت برسمة الحليب', '{coffee,demo}'),
  ('https://upload.wikimedia.org/wikipedia/commons/thumb/c/c6/Latte_art_3.jpg/1280px-Latte_art_3.jpg', 'image', 'image/jpeg', 1500, 1000, 'Spanish latte being poured', 'سكب السبانش لاتيه', '{coffee,demo}'),
  ('https://upload.wikimedia.org/wikipedia/commons/thumb/c/cd/Coffee_with_cream_and_sugar_%28Unsplash%29.jpg/1280px-Coffee_with_cream_and_sugar_%28Unsplash%29.jpg', 'image', 'image/jpeg', 1510, 1000, 'Cappuccino in a red cup', 'كابتشينو في فنجان أحمر', '{coffee,demo}'),
  ('https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/Cappuccinos_and_cake_%28Unsplash%29.jpg/1280px-Cappuccinos_and_cake_%28Unsplash%29.jpg', 'image', 'image/jpeg', 1500, 1000, 'Cappuccinos and a slice of cake on a café table', 'كابتشينو وقطعة كيك على طاولة المقهى', '{banner,demo}'),
  ('https://upload.wikimedia.org/wikipedia/commons/thumb/a/ae/Close-up_of_Hand_Holding_Coffee_Machine_-_Credit_to_http_homedust.com_%2842368420594%29.jpg/1280px-Close-up_of_Hand_Holding_Coffee_Machine_-_Credit_to_http_homedust.com_%2842368420594%29.jpg', 'image', 'image/jpeg', 1500, 1000, 'Espresso pulled at the machine', 'تحضير الإسبريسو', '{banner,demo}'),
  ('https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Breakfast_on_a_table_%28Unsplash%29.jpg/1280px-Breakfast_on_a_table_%28Unsplash%29.jpg', 'image', 'image/jpeg', 1000, 1500, 'Cappuccino and croissant by the window', 'كابتشينو وكرواسون بجانب النافذة', '{banner,demo}')
on conflict (storage_path) do nothing;

-- ---------- categories + products ----------
do $$
declare
  c jsonb; p jsonb; cid uuid; pid uuid; mid uuid; ord int := 0;
  menu jsonb := $json$[
  {"en":"Breakfast","ar":"الفطور","icon":"egg-fried","items":[
    ["eggs-benedict","Eggs Benedict","بيض بنديكت","Poached eggs, hollandaise, toasted brioche","بيض مسلوق مع صلصة الهولنديز وخبز البريوش",48,["eggs","milk","gluten"],[],true],
    ["shakshuka","Shakshuka","شكشوكة","Eggs baked in spiced tomato and peppers","بيض مطهو في صلصة الطماطم والفلفل المتبلة",42,["eggs","gluten"],["vegetarian","spicy"],false],
    ["foul-medames","Foul Medames","فول مدمس","Slow-cooked fava beans, olive oil, lemon, warm bread","فول مطهو ببطء مع زيت الزيتون والليمون والخبز",32,["gluten"],["vegan"],false],
    ["halloumi-croissant","Halloumi Croissant","كرواسون حلوم","Grilled halloumi, tomato, za'atar in a butter croissant","حلوم مشوي مع الطماطم والزعتر في كرواسون بالزبدة",34,["milk","gluten","sesame"],["vegetarian"],false],
    ["labneh-manakish","Labneh Manakish","منقوشة لبنة","Fresh labneh, mint, olives on stone-baked dough","لبنة طازجة مع النعناع والزيتون على عجينة مخبوزة",26,["milk","gluten"],["vegetarian"],false],
    ["acai-bowl","Açaí Bowl","وعاء الأساي","Açaí, granola, banana, berries, honey","أساي مع الغرانولا والموز والتوت والعسل",42,["tree_nuts","gluten"],["vegetarian"],false]]},
  {"en":"Hot Coffee","ar":"القهوة الساخنة","icon":"coffee","items":[
    ["espresso","Espresso","إسبريسو","A short, rich double shot","جرعة مزدوجة مركزة وغنية",14,[],["vegan"],false,3],
    ["americano","Americano","أمريكانو","Double espresso lengthened with hot water","إسبريسو مزدوج مع الماء الساخن",18,[],["vegan"],false,4],
    ["cappuccino","Cappuccino","كابتشينو","Double espresso, steamed milk, deep foam","إسبريسو مزدوج مع حليب مبخر ورغوة كثيفة",22,["milk"],[],true,1],
    ["latte","Latte","لاتيه","Double espresso, silky steamed milk","إسبريسو مزدوج مع حليب مبخر ناعم",23,["milk"],[],false,2],
    ["flat-white","Flat White","فلات وايت","Ristretto shots, thin velvety milk","جرعات ريستريتو مع حليب مخملي خفيف",24,["milk"],[],false,5],
    ["spanish-latte","Spanish Latte","سبانش لاتيه","Espresso, milk and condensed milk","إسبريسو مع الحليب والحليب المكثف",26,["milk"],["signature"],true,6],
    ["arabic-coffee","Arabic Coffee","قهوة عربية","Light-roast coffee with cardamom and saffron, served with dates","قهوة عربية بالهيل والزعفران تقدم مع التمر",20,[],["vegan"],false]]},
  {"en":"Cold Coffee","ar":"القهوة الباردة","icon":"cup-soda","items":[
    ["iced-latte","Iced Latte","آيس لاتيه","Espresso over ice and cold milk","إسبريسو على الثلج مع حليب بارد",25,["milk"],[],false],
    ["iced-spanish-latte","Iced Spanish Latte","آيس سبانش لاتيه","Our Spanish latte, over ice","السبانش لاتيه الخاص بنا مع الثلج",28,["milk"],["signature"],false],
    ["cold-brew","Cold Brew","كولد برو","Steeped for 18 hours, smooth and low in acidity","منقوع لمدة ١٨ ساعة، ناعم وقليل الحموضة",24,[],["vegan"],false]]},
  {"en":"Tea","ar":"الشاي","icon":"leaf","items":[
    ["karak-chai","Karak Chai","شاي كرك","Strong black tea, milk, cardamom","شاي أسود قوي مع الحليب والهيل",15,["milk"],[],false],
    ["moroccan-mint-tea","Moroccan Mint Tea","شاي مغربي بالنعناع","Green tea with fresh mint, lightly sweet","شاي أخضر بالنعناع الطازج، محلى قليلاً",18,[],["vegan"],false]]},
  {"en":"Fresh Juices","ar":"العصائر الطازجة","icon":"citrus","items":[
    ["orange-juice","Fresh Orange","برتقال طازج","Pressed to order","يعصر عند الطلب",22,[],["vegan"],false],
    ["lemon-mint","Lemon Mint","ليمون بالنعناع","Lemon, fresh mint, crushed ice","ليمون ونعناع طازج مع ثلج مجروش",20,[],["vegan"],false],
    ["avocado-date-shake","Avocado Date Shake","شيك أفوكادو بالتمر","Avocado, Medjool dates, milk, honey","أفوكادو وتمر مجهول وحليب وعسل",32,["milk","tree_nuts"],["vegetarian","contains_nuts"],false]]},
  {"en":"Sandwiches","ar":"السندويشات","icon":"sandwich","items":[
    ["club-sandwich","Club Sandwich","كلوب ساندويتش","Chicken, turkey, egg, cheese, toasted bread","دجاج وديك رومي وبيض وجبن على خبز محمص",44,["gluten","eggs","milk","mustard"],[],false],
    ["halloumi-pesto-panini","Halloumi Pesto Panini","بانيني حلوم بالبيستو","Halloumi, basil pesto, roasted peppers","حلوم وبيستو الريحان والفلفل المشوي",38,["gluten","milk","tree_nuts"],["vegetarian","contains_nuts"],false],
    ["chicken-shawarma-wrap","Chicken Shawarma Wrap","شاورما دجاج","Marinated chicken, garlic sauce, pickles","دجاج متبل مع صلصة الثوم والمخلل",36,["gluten","eggs"],[],false]]},
  {"en":"Main Courses","ar":"الأطباق الرئيسية","icon":"chef-hat","items":[
    ["grilled-chicken-platter","Grilled Chicken Platter","طبق دجاج مشوي","Half chicken, garlic sauce, fries, salad","نصف دجاجة مع صلصة الثوم والبطاطا والسلطة",68,["eggs"],["gluten_free"],false],
    ["salmon-freekeh","Salmon with Freekeh","سلمون مع الفريكة","Roasted salmon, smoked freekeh, lemon herb dressing","سلمون مشوي مع فريكة مدخنة وصلصة الليمون والأعشاب",89,["fish","gluten"],[],true],
    ["mushroom-risotto","Mushroom Risotto","ريزوتو الفطر","Arborio rice, wild mushrooms, parmesan","أرز أربوريو مع الفطر البري والبارميزان",62,["milk"],["vegetarian","gluten_free"],false]]},
  {"en":"Desserts","ar":"الحلويات","icon":"cake-slice","items":[
    ["kunafa","Kunafa","كنافة","Warm cheese kunafa, orange-blossom syrup, pistachio","كنافة بالجبن الساخن مع القطر وماء الزهر والفستق",34,["milk","gluten","tree_nuts"],["contains_nuts","signature"],true],
    ["chocolate-cake","Chocolate Cake","كيك الشوكولاتة","Layers of dark chocolate sponge and ganache","طبقات من كيك الشوكولاتة الداكنة والغاناش",34,["milk","gluten","eggs"],["vegetarian"],true],
    ["pistachio-cheesecake","Pistachio Cheesecake","تشيز كيك الفستق","Baked cheesecake, pistachio cream","تشيز كيك مخبوز مع كريمة الفستق",36,["milk","gluten","eggs","tree_nuts"],["contains_nuts"],false],
    ["umm-ali","Umm Ali","أم علي","Baked puff pastry, milk, nuts, raisins","عجينة مخبوزة بالحليب والمكسرات والزبيب",30,["milk","gluten","tree_nuts"],["contains_nuts"],false]]},
  {"en":"Bakery","ar":"المخبوزات","icon":"croissant","items":[
    ["butter-croissant","Butter Croissant","كرواسون بالزبدة","Laminated with French butter, baked every morning","مصنوع بالزبدة الفرنسية ويخبز كل صباح",14,["milk","gluten","eggs"],["vegetarian"],false],
    ["zaatar-croissant","Za'atar Croissant","كرواسون بالزعتر","Butter croissant with za'atar and olive oil","كرواسون بالزبدة مع الزعتر وزيت الزيتون",16,["milk","gluten","sesame"],["vegetarian"],false],
    ["date-maamoul","Date Maamoul (3 pcs)","معمول بالتمر (٣ قطع)","Semolina shortbread filled with dates","معمول السميد المحشو بالتمر",18,["gluten","milk"],["vegetarian"],false]]},
  {"en":"Seasonal Specials","ar":"أطباق الموسم","icon":"sparkles","items":[
    ["festive-hot-chocolate","Festive Hot Chocolate","هوت شوكليت الموسم","Dark chocolate, cinnamon, whipped cream","شوكولاتة داكنة مع القرفة والكريمة المخفوقة",28,["milk"],["vegetarian"],true],
    ["saffron-latte","Saffron Latte","لاتيه بالزعفران","Espresso, milk, saffron and a touch of rose","إسبريسو مع الحليب والزعفران ولمسة من الورد",29,["milk"],["signature"],false]]}
  ]$json$::jsonb;
  photo_alts text[] := array['Cappuccino with rosetta latte art', 'Milk poured into a latte', 'Espresso poured into a white cup',
    'Black coffee on a terrace table', 'Flat white with latte art', 'Spanish latte being poured'];
begin
  for c in select * from jsonb_array_elements(menu) loop
    ord := ord + 1;
    select ct.category_id into cid from public.category_translations ct where ct.locale = 'en' and ct.name = c ->> 'en';
    if cid is null then
      insert into public.categories (icon, display_order) values (c ->> 'icon', ord) returning id into cid;
      insert into public.category_translations (category_id, locale, name) values (cid, 'en', c ->> 'en'), (cid, 'ar', c ->> 'ar');
    end if;
    for p in select * from jsonb_array_elements(c -> 'items') loop
      insert into public.products (category_id, slug, base_price, status, is_featured, display_order)
      values (cid, p ->> 0, (p ->> 5)::numeric, 'active', (p ->> 8)::boolean,
              (select count(*) from public.products where category_id = cid))
      on conflict (slug) do nothing returning id into pid;
      continue when pid is null;
      insert into public.product_translations (product_id, locale, name, short_description, description) values
        (pid, 'en', p ->> 1, p ->> 3, p ->> 3), (pid, 'ar', p ->> 2, p ->> 4, p ->> 4);
      insert into public.product_allergens (product_id, allergen_key) select pid, jsonb_array_elements_text(p -> 6);
      insert into public.product_dietary_labels (product_id, label_key) select pid, jsonb_array_elements_text(p -> 7);
      if jsonb_array_length(p) > 9 then
        select id into mid from public.media where alt_en = photo_alts[(p ->> 9)::int];
        if mid is not null then insert into public.product_media (product_id, media_id, is_primary) values (pid, mid, true); end if;
      end if;
      insert into public.branch_products (branch_id, product_id) select b.id, pid from public.branches b
      on conflict do nothing;
    end loop;
  end loop;
end $$;

-- Extra demo photos: second cappuccino shot in the gallery.
insert into public.product_media (product_id, media_id, display_order)
select p.id, m.id, 1 from public.products p, public.media m
where p.slug = 'cappuccino' and m.alt_en = 'Cappuccino in a red cup' on conflict do nothing;

-- ---------- branch prices (spec §7.1 example) + a sold-out item ----------
update public.branch_products bp set custom_price = v.price
from (values ('bas-mall', 'cappuccino', 24), ('bas-mall', 'latte', 25), ('bas-mall', 'americano', 20),
             ('reem-hospital', 'cappuccino', 20), ('reem-hospital', 'latte', 21),
             ('zayed-airport', 'cappuccino', 26), ('zayed-airport', 'latte', 27), ('zayed-airport', 'americano', 22),
             ('zayed-airport', 'spanish-latte', 30)) v(branch, product, price),
     public.branches b, public.products p
where b.slug = v.branch and p.slug = v.product and bp.branch_id = b.id and bp.product_id = p.id;

update public.branch_products bp set is_available = false
from public.branches b, public.products p
where b.slug = 'galleria-mall' and p.slug = 'kunafa' and bp.branch_id = b.id and bp.product_id = p.id;

-- ---------- offers ----------
do $$
declare oid uuid; bas uuid := (select id from public.branches where slug = 'bas-mall');
begin
  if exists (select 1 from public.offers) then return; end if;

  insert into public.offers (offer_type, status, scope, display_priority, start_at, end_at)
  values ('festive', 'active', 'global', 10, now() - interval '1 day', now() + interval '30 days') returning id into oid;
  insert into public.offer_translations (offer_id, locale, title, short_description, description, terms) values
    (oid, 'en', 'Festive Specials', 'Seasonal drinks and desserts, for a limited time',
     'Our festive hot chocolate and saffron latte are back for the season.', 'While stocks last. Available at all branches.'),
    (oid, 'ar', 'أطباق الموسم', 'مشروبات وحلويات موسمية لفترة محدودة',
     'عادت الشوكولاتة الساخنة ولاتيه الزعفران لهذا الموسم.', 'حتى نفاد الكمية. متوفر في جميع الفروع.');
  insert into public.offer_products (offer_id, product_id) select oid, id from public.products where slug in ('festive-hot-chocolate', 'saffron-latte');

  insert into public.offers (offer_type, status, scope, display_priority, start_at)
  values ('bogo', 'active', 'branch', 5, now() - interval '1 day') returning id into oid;
  insert into public.offer_branches (offer_id, branch_id) values (oid, bas);
  insert into public.offer_translations (offer_id, locale, title, short_description, terms) values
    (oid, 'en', 'Buy one, get one: iced coffees', 'Weekdays 2–5 pm at BAS Mall', 'Same drink, same size. Cannot be combined with other offers.'),
    (oid, 'ar', 'اشترِ واحدًا واحصل على الثاني: القهوة المثلجة', 'أيام الأسبوع من ٢ إلى ٥ مساءً في باس مول', 'نفس المشروب ونفس الحجم. لا يمكن دمجه مع عروض أخرى.');

  insert into public.offers (offer_type, status, scope, display_priority, start_at, end_at)
  values ('announcement', 'active', 'global', 1, now() + interval '20 days', now() + interval '50 days') returning id into oid;
  insert into public.offer_translations (offer_id, locale, title, short_description) values
    (oid, 'en', 'Ramadan evenings', 'Iftar and suhoor menus — coming soon'),
    (oid, 'ar', 'أمسيات رمضان', 'قوائم الإفطار والسحور — قريبًا');
end $$;

-- ---------- banners ----------
do $$
declare bid uuid;
begin
  if exists (select 1 from public.banners) then return; end if;
  insert into public.banners (media_id, status, scope, display_order, start_at)
  values ((select id from public.media where alt_en like 'Cappuccinos and a slice%'), 'active', 'global', 1, now() - interval '1 day')
  returning id into bid;
  insert into public.banner_translations (banner_id, locale, title, headline, subline) values
    (bid, 'en', 'The Art of the Blend', 'The Art of the Blend', 'Coffee, pastry and time well spent'),
    (bid, 'ar', 'فن المزج', 'فن المزج', 'قهوة ومعجنات ووقت يستحق');

  insert into public.banners (media_id, status, scope, display_order, start_at, end_at)
  values ((select id from public.media where alt_en like 'Cappuccino and croissant%'), 'active', 'global', 2,
          now() - interval '1 day', now() + interval '30 days') returning id into bid;
  insert into public.banner_translations (banner_id, locale, title, headline, subline) values
    (bid, 'en', 'Morning ritual', 'Morning ritual', 'Fresh croissants from 7 am'),
    (bid, 'ar', 'طقوس الصباح', 'طقوس الصباح', 'كرواسون طازج من السابعة صباحًا');

  insert into public.banners (media_id, status, scope, display_order, start_at)
  values ((select id from public.media where alt_en like 'Espresso pulled%'), 'active', 'branch', 3, now() - interval '1 day')
  returning id into bid;
  insert into public.banner_branches (banner_id, branch_id) select bid, id from public.branches where slug = 'zayed-airport';
  insert into public.banner_translations (banner_id, locale, title, headline, subline) values
    (bid, 'en', 'Before you fly', 'Before you fly', 'Espresso in under three minutes'),
    (bid, 'ar', 'قبل رحلتك', 'قبل رحلتك', 'إسبريسو في أقل من ثلاث دقائق');
end $$;
