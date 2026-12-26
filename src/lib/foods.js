// Common Indian foods (plus a few everyday extras), per typical home or canteen portion.
// Values are approximate averages from standard Indian nutrition tables; restaurant versions
// usually carry more oil. k = kcal, p = protein g, c = carbs g, f = fat g.
export const FOODS = [
  // Breakfast / tiffin
  { n: 'Idli', portion: '2 idlis', k: 120, p: 4, c: 25, f: 0.5 },
  { n: 'Idli with sambar', portion: '2 idlis + 1 bowl', k: 230, p: 9, c: 42, f: 3 },
  { n: 'Plain dosa', portion: '1 dosa', k: 170, p: 4, c: 28, f: 4 },
  { n: 'Masala dosa', portion: '1 dosa', k: 390, p: 8, c: 55, f: 15 },
  { n: 'Rava dosa', portion: '1 dosa', k: 220, p: 4, c: 30, f: 9 },
  { n: 'Onion uttapam', portion: '1 uttapam', k: 250, p: 6, c: 38, f: 8 },
  { n: 'Onion dosa + vada', portion: '1 dosa + 1 vada', k: 550, p: 12, c: 60, f: 25 },
  { n: 'Pesarattu', portion: '1 pesarattu', k: 210, p: 10, c: 28, f: 6 },
  { n: 'Medu vada', portion: '2 vadas', k: 290, p: 9, c: 26, f: 17 },
  { n: 'Upma', portion: '1 bowl (200 g)', k: 250, p: 6, c: 38, f: 8 },
  { n: 'Poha', portion: '1 plate (200 g)', k: 270, p: 5, c: 45, f: 8 },
  { n: 'Pongal (ven pongal)', portion: '1 bowl (200 g)', k: 320, p: 9, c: 44, f: 12 },
  { n: 'Aloo paratha', portion: '1 paratha', k: 300, p: 6, c: 40, f: 13 },
  { n: 'Paneer paratha', portion: '1 paratha', k: 330, p: 12, c: 36, f: 15 },
  { n: 'Puri bhaji', portion: '2 puris + bhaji', k: 420, p: 8, c: 50, f: 21 },
  { n: 'Chole bhature', portion: '2 bhature + chole', k: 650, p: 18, c: 80, f: 29 },
  { n: 'Besan chilla', portion: '2 chillas', k: 240, p: 12, c: 28, f: 9 },
  { n: 'Bread omelette', portion: '2 slices + 2 eggs', k: 330, p: 17, c: 28, f: 16 },
  { n: 'Boiled egg', portion: '1 egg', k: 78, p: 6, c: 0.6, f: 5 },
  { n: 'Egg omelette', portion: '2 eggs', k: 190, p: 13, c: 1, f: 15 },
  { n: 'Egg bhurji', portion: '2 eggs', k: 210, p: 13, c: 4, f: 16 },
  { n: 'Oats with milk', portion: '1 bowl (40 g oats)', k: 250, p: 10, c: 36, f: 7 },
  { n: 'Cornflakes with milk', portion: '1 bowl', k: 220, p: 8, c: 38, f: 5 },
  { n: 'Sabudana khichdi', portion: '1 bowl (200 g)', k: 380, p: 4, c: 60, f: 14 },
  { n: 'Coconut chutney', portion: '2 tbsp', k: 70, p: 1, c: 3, f: 6 },

  // Rice dishes
  { n: 'Steamed rice', portion: '1 cup cooked (150 g)', k: 195, p: 4, c: 43, f: 0.4 },
  { n: 'Jeera rice', portion: '1 cup (150 g)', k: 240, p: 4, c: 42, f: 6 },
  { n: 'Curd rice', portion: '1 bowl (250 g)', k: 300, p: 9, c: 45, f: 9 },
  { n: 'Lemon rice', portion: '1 bowl (200 g)', k: 300, p: 5, c: 50, f: 9 },
  { n: 'Tamarind rice (pulihora)', portion: '1 bowl (200 g)', k: 330, p: 5, c: 52, f: 11 },
  { n: 'Veg pulao', portion: '1 plate (250 g)', k: 350, p: 7, c: 58, f: 10 },
  { n: 'Veg biryani', portion: '1 plate (300 g)', k: 420, p: 9, c: 64, f: 14 },
  { n: 'Chicken biryani', portion: '1 plate (300 g)', k: 490, p: 25, c: 58, f: 17 },
  { n: 'Mutton biryani', portion: '1 plate (300 g)', k: 560, p: 26, c: 56, f: 25 },
  { n: 'Egg biryani', portion: '1 plate (300 g)', k: 450, p: 18, c: 60, f: 15 },
  { n: 'Veg fried rice', portion: '1 plate (250 g)', k: 380, p: 7, c: 60, f: 12 },
  { n: 'Chicken fried rice', portion: '1 plate (250 g)', k: 450, p: 20, c: 58, f: 15 },
  { n: 'Khichdi', portion: '1 bowl (250 g)', k: 290, p: 11, c: 48, f: 6 },
  { n: 'Bisi bele bath', portion: '1 bowl (250 g)', k: 340, p: 10, c: 52, f: 10 },
  { n: 'Sambar rice', portion: '1 plate (300 g)', k: 360, p: 10, c: 62, f: 7 },
  { n: 'Rasam rice', portion: '1 plate (300 g)', k: 280, p: 6, c: 55, f: 3 },
  { n: 'Rice + dal', portion: '1 plate (1½ cups rice + 1 bowl dal)', k: 460, p: 14, c: 90, f: 5 },
  { n: 'Rice + curry', portion: '1 plate (rice + small bowl veg curry)', k: 400, p: 12, c: 70, f: 8 },
  { n: 'Rice + egg bhurji', portion: '1 plate (rice + 2 eggs)', k: 550, p: 20, c: 72, f: 16 },
  { n: 'Soya rice', portion: '1 plate (300 g)', k: 555, p: 23, c: 88, f: 11 },

  // Breads
  { n: 'Roti / chapati', portion: '1 roti', k: 100, p: 3, c: 18, f: 2 },
  { n: 'Phulka (no ghee)', portion: '1 phulka', k: 75, p: 2.5, c: 15, f: 0.5 },
  { n: 'Plain paratha', portion: '1 paratha', k: 230, p: 5, c: 32, f: 9 },
  { n: 'Butter naan', portion: '1 naan', k: 320, p: 9, c: 50, f: 9 },
  { n: 'Tandoori roti', portion: '1 roti', k: 130, p: 4, c: 25, f: 1 },
  { n: 'Puri', portion: '1 puri', k: 100, p: 1.5, c: 10, f: 6 },
  { n: 'Kerala parotta', portion: '1 parotta', k: 260, p: 5, c: 35, f: 11 },
  { n: 'Bread slice', portion: '1 slice', k: 70, p: 2.5, c: 13, f: 1 },

  // Dals and veg curries
  { n: 'Dal (toor/moong)', portion: '1 bowl (150 ml)', k: 150, p: 8, c: 20, f: 4 },
  { n: 'Dal tadka', portion: '1 bowl', k: 180, p: 9, c: 20, f: 7 },
  { n: 'Dal makhani', portion: '1 bowl', k: 280, p: 10, c: 24, f: 16 },
  { n: 'Sambar', portion: '1 bowl (150 ml)', k: 130, p: 6, c: 18, f: 4 },
  { n: 'Rasam', portion: '1 bowl (150 ml)', k: 60, p: 2, c: 9, f: 2 },
  { n: 'Rajma', portion: '1 bowl', k: 210, p: 10, c: 28, f: 6 },
  { n: 'Chole (chana masala)', portion: '1 bowl', k: 240, p: 10, c: 32, f: 8 },
  { n: 'Paneer butter masala', portion: '1 bowl', k: 380, p: 14, c: 12, f: 31 },
  { n: 'Palak paneer', portion: '1 bowl', k: 280, p: 14, c: 10, f: 20 },
  { n: 'Paneer bhurji', portion: '1 bowl (100 g paneer)', k: 300, p: 17, c: 8, f: 22 },
  { n: 'Kadai paneer', portion: '1 bowl', k: 320, p: 14, c: 12, f: 24 },
  { n: 'Aloo gobi', portion: '1 bowl', k: 170, p: 4, c: 20, f: 8 },
  { n: 'Bhindi fry', portion: '1 bowl', k: 160, p: 3, c: 12, f: 11 },
  { n: 'Mixed veg curry', portion: '1 bowl', k: 170, p: 4, c: 16, f: 10 },
  { n: 'Veg poriyal / thoran', portion: '1 bowl', k: 120, p: 3, c: 10, f: 8 },
  { n: 'Baingan bharta', portion: '1 bowl', k: 150, p: 3, c: 14, f: 9 },
  { n: 'Aloo sabzi', portion: '1 bowl', k: 190, p: 3, c: 26, f: 8 },
  { n: 'Kadhi', portion: '1 bowl', k: 160, p: 6, c: 12, f: 10 },
  { n: 'Avial', portion: '1 bowl', k: 180, p: 4, c: 12, f: 13 },
  { n: 'Gongura pachadi', portion: '2 tbsp', k: 60, p: 1, c: 3, f: 5 },

  // Non-veg
  { n: 'Chicken curry', portion: '1 bowl (2 pieces)', k: 300, p: 26, c: 8, f: 18 },
  { n: 'Butter chicken', portion: '1 bowl', k: 440, p: 28, c: 12, f: 31 },
  { n: 'Chicken tikka', portion: '6 pieces (150 g)', k: 260, p: 35, c: 5, f: 11 },
  { n: 'Tandoori chicken', portion: '2 pieces (leg)', k: 300, p: 36, c: 4, f: 15 },
  { n: 'Chicken 65', portion: '1 plate (150 g)', k: 380, p: 28, c: 14, f: 23 },
  { n: 'Grilled chicken breast', portion: '150 g', k: 250, p: 46, c: 0, f: 6 },
  { n: 'Chilli chicken', portion: '1 plate', k: 400, p: 26, c: 20, f: 24 },
  { n: 'Mutton curry', portion: '1 bowl (3 pieces)', k: 380, p: 26, c: 8, f: 27 },
  { n: 'Fish curry', portion: '1 bowl (2 pieces)', k: 240, p: 24, c: 6, f: 13 },
  { n: 'Fish fry', portion: '2 pieces', k: 280, p: 26, c: 8, f: 16 },
  { n: 'Prawn masala', portion: '1 bowl', k: 250, p: 24, c: 8, f: 13 },
  { n: 'Egg curry', portion: '2 eggs + gravy', k: 260, p: 14, c: 8, f: 19 },
  { n: 'Keema', portion: '1 bowl', k: 350, p: 24, c: 6, f: 26 },

  // Street food and snacks
  { n: 'Samosa', portion: '1 samosa', k: 260, p: 4, c: 28, f: 15 },
  { n: 'Pav bhaji', portion: '2 pav + bhaji', k: 450, p: 10, c: 60, f: 19 },
  { n: 'Vada pav', portion: '1 vada pav', k: 300, p: 6, c: 42, f: 12 },
  { n: 'Pani puri', portion: '6 puris', k: 200, p: 4, c: 32, f: 6 },
  { n: 'Bhel puri', portion: '1 plate', k: 250, p: 6, c: 40, f: 8 },
  { n: 'Pakora / bajji', portion: '4 pieces', k: 280, p: 6, c: 24, f: 18 },
  { n: 'Mirchi bajji', portion: '2 pieces', k: 240, p: 4, c: 22, f: 15 },
  { n: 'Dhokla', portion: '4 pieces', k: 160, p: 6, c: 24, f: 4 },
  { n: 'Veg puff', portion: '1 puff', k: 280, p: 5, c: 28, f: 17 },
  { n: 'Egg puff', portion: '1 puff', k: 300, p: 9, c: 26, f: 18 },
  { n: 'Veg momos (steamed)', portion: '6 pieces', k: 250, p: 7, c: 40, f: 6 },
  { n: 'Chicken momos (steamed)', portion: '6 pieces', k: 300, p: 16, c: 36, f: 9 },
  { n: 'Veg hakka noodles', portion: '1 plate', k: 400, p: 8, c: 60, f: 14 },
  { n: 'Maggi noodles', portion: '1 packet (70 g)', k: 310, p: 7, c: 43, f: 12 },
  { n: 'Paneer maggi', portion: '1 packet + paneer', k: 530, p: 18, c: 57, f: 25 },
  { n: 'Pizza', portion: '1 small pizza (4 slices)', k: 800, p: 36, c: 96, f: 32 },
  { n: 'Chicken sandwich (Subway)', portion: '1 large sub', k: 565, p: 41, c: 71, f: 13 },
  { n: 'Roasted chana', portion: '30 g', k: 110, p: 6, c: 18, f: 2 },
  { n: 'Sprouts chaat', portion: '1 bowl', k: 150, p: 9, c: 24, f: 2 },
  { n: 'Murukku', portion: '3 small pieces (30 g)', k: 160, p: 2, c: 17, f: 9 },
  { n: 'Mixture / namkeen', portion: '30 g', k: 160, p: 4, c: 14, f: 10 },
  { n: 'Peanuts, roasted', portion: '30 g', k: 170, p: 7, c: 5, f: 14 },
  { n: 'Almonds', portion: '10 almonds', k: 70, p: 2.5, c: 2.5, f: 6 },
  // Biscuits: pack values per 100 g, averaged across brands and scaled to the portion
  { n: 'Biscuits (any kind, average)', portion: '4 biscuits (30 g)', k: 145, p: 2, c: 21, f: 6 },
  { n: 'Glucose biscuits (Parle-G)', portion: '4 biscuits (20 g)', k: 90, p: 1.3, c: 15, f: 2.7 },
  { n: 'Butter / cashew biscuits (Good Day)', portion: '2 biscuits (17 g)', k: 85, p: 1.1, c: 11.5, f: 4 },
  { n: 'Salted biscuits (Monaco, KrackJack)', portion: '5 biscuits (15 g)', k: 75, p: 1, c: 10, f: 3 },
  { n: 'Milk biscuits (Milk Bikis)', portion: '4 biscuits (28 g)', k: 130, p: 2.2, c: 20, f: 4.2 },
  { n: 'Digestive biscuits', portion: '2 biscuits (20 g)', k: 95, p: 1.5, c: 13, f: 4 },
  { n: 'Bourbon biscuits', portion: '2 biscuits (25 g)', k: 120, p: 1.3, c: 18, f: 5 },
  { n: 'Cream biscuits (Oreo, Jim Jam)', portion: '2 biscuits (22 g)', k: 105, p: 1.2, c: 16, f: 4.3 },
  { n: 'Choco chip biscuits (Hide & Seek)', portion: '3 biscuits (24 g)', k: 115, p: 1.4, c: 17, f: 4.6 },
  { n: 'Choco filled biscuits (Dark Fantasy)', portion: '2 biscuits (25 g)', k: 125, p: 1.5, c: 16, f: 6 },
  { n: 'Osmania biscuits', portion: '2 biscuits (30 g)', k: 150, p: 2, c: 18, f: 8 },
  { n: 'Rusk', portion: '2 rusks (25 g)', k: 105, p: 2.5, c: 18, f: 2.5 },
  { n: 'Marie biscuits', portion: '4 biscuits', k: 120, p: 2, c: 20, f: 3 },
  { n: 'Potato chips', portion: '1 small packet (30 g)', k: 160, p: 2, c: 15, f: 10 },

  // Dairy and drinks
  { n: 'Curd / dahi', portion: '1 bowl (150 g)', k: 90, p: 5, c: 7, f: 5 },
  { n: 'Raita', portion: '1 bowl', k: 70, p: 3, c: 6, f: 4 },
  { n: 'Paneer, raw', portion: '100 g', k: 265, p: 18, c: 3, f: 20 },
  { n: 'Milk (toned)', portion: '1 glass (250 ml)', k: 150, p: 8, c: 12, f: 7.5 },
  { n: 'Tea with milk (normal tea)', portion: '1 cup (with sugar)', k: 90, p: 3, c: 12, f: 3 },
  { n: 'Ginger tea (adrak chai)', portion: '1 cup (with sugar)', k: 90, p: 3, c: 12, f: 3 },
  { n: 'Masala chai', portion: '1 cup (with sugar)', k: 90, p: 3, c: 12, f: 3 },
  { n: 'Filter coffee', portion: '1 cup (with sugar)', k: 100, p: 3, c: 13, f: 4 },
  { n: 'Black coffee', portion: '1 cup', k: 5, p: 0.3, c: 0, f: 0 },
  { n: 'Green tea', portion: '1 cup', k: 2, p: 0, c: 0, f: 0 },
  { n: 'Buttermilk (chaas)', portion: '1 glass', k: 40, p: 2, c: 4, f: 1.5 },
  { n: 'Sweet lassi', portion: '1 glass', k: 220, p: 7, c: 32, f: 7 },
  { n: 'Mango lassi', portion: '1 glass', k: 260, p: 7, c: 42, f: 7 },
  { n: 'Fresh lime soda (sweet)', portion: '1 glass', k: 90, p: 0, c: 23, f: 0 },
  { n: 'Coconut water', portion: '1 glass', k: 45, p: 0.5, c: 9, f: 0.5 },
  { n: 'Fruit juice', portion: '1 glass (250 ml)', k: 120, p: 1, c: 28, f: 0 },
  { n: 'Soft drink', portion: '1 can (330 ml)', k: 140, p: 0, c: 35, f: 0 },
  { n: 'Milk protein drink', portion: '1 scoop in milk', k: 275, p: 33, c: 15, f: 9 },
  { n: 'Whey protein', portion: '1 scoop in water', k: 120, p: 24, c: 3, f: 1.5 },
  { n: 'Beer', portion: '1 pint (500 ml)', k: 215, p: 2, c: 18, f: 0 },

  // Fruit
  { n: 'Banana', portion: '1 medium', k: 105, p: 1.3, c: 27, f: 0.4 },
  { n: 'Apple', portion: '1 medium', k: 95, p: 0.5, c: 25, f: 0.3 },
  { n: 'Mango', portion: '1 cup sliced', k: 100, p: 1.4, c: 25, f: 0.6 },
  { n: 'Papaya', portion: '1 cup', k: 60, p: 0.7, c: 15, f: 0.4 },
  { n: 'Orange', portion: '1 medium', k: 60, p: 1.2, c: 15, f: 0.2 },
  { n: 'Guava', portion: '1 medium', k: 70, p: 2.5, c: 14, f: 1 },
  { n: 'Watermelon', portion: '1 cup', k: 45, p: 1, c: 11, f: 0.2 },
  { n: 'Grapes', portion: '1 cup', k: 100, p: 1, c: 27, f: 0.2 },

  // Sweets
  { n: 'Gulab jamun', portion: '2 pieces', k: 300, p: 4, c: 44, f: 12 },
  { n: 'Rasgulla', portion: '2 pieces', k: 240, p: 4, c: 50, f: 2 },
  { n: 'Jalebi', portion: '2 pieces (50 g)', k: 200, p: 1, c: 30, f: 8 },
  { n: 'Kheer / payasam', portion: '1 bowl', k: 250, p: 6, c: 36, f: 9 },
  { n: 'Semiya dessert', portion: '1 bowl', k: 270, p: 5, c: 43, f: 9 },
  { n: 'Laddu (besan)', portion: '1 laddu', k: 180, p: 3, c: 20, f: 10 },
  { n: 'Mysore pak', portion: '1 piece', k: 200, p: 2, c: 16, f: 14 },
  { n: 'Halwa (gajar/sooji)', portion: '1 bowl (100 g)', k: 300, p: 4, c: 40, f: 14 },
  { n: 'Ice cream', portion: '1 scoop', k: 140, p: 2.5, c: 17, f: 7 },
  { n: 'Dark chocolate', portion: '2 squares (20 g)', k: 110, p: 1.5, c: 9, f: 8 },
];

// Offered under Snacks until you have enough snacks of your own logged there.
export const SNACK_PICKS = [
  'Tea with milk (normal tea)', 'Ginger tea (adrak chai)', 'Biscuits (any kind, average)',
  'Glucose biscuits (Parle-G)', 'Butter / cashew biscuits (Good Day)', 'Salted biscuits (Monaco, KrackJack)',
];

/** The same food typed slightly differently ("Rice+ curry", "rice + curry") has the same key. */
export const foodKey = (name) => name.toLowerCase().replace(/[\s+()/,.-]+/g, ' ').trim();

/**
 * Rice + curry was often saved with calories but 0 g carbs and fat. Fill in only those two, scaled to
 * the calories, from rice plus an average South Indian home curry (sambar, rasam, poriyal, avial, mixed veg).
 */
export function fillRiceCurry(s) {
  const base = FOODS.find((f) => f.n === 'Rice + curry');
  const fix = (f) => (foodKey(f.n) === 'rice curry' && !f.c && !f.f
    ? { ...f, c: Math.round((base.c * f.k) / base.k), f: Math.round((base.f * f.k) / base.k) } : f);
  return { ...s, foods: s.foods.map(fix), customFoods: s.customFoods.map(fix) };
}

/** Edit distance, capped: good enough to forgive one or two typos (biriyani, chapathi). */
function near(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j += 1) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return false;
    prev = cur;
  }
  return prev[b.length] <= max;
}

const tokens = (name) => name.split(/[\s/(),+-]+/).filter(Boolean);

export function searchFoods(query, custom = []) {
  // Your own version of a food replaces the built-in one, so it never shows twice.
  const own = new Set(custom.map((f) => foodKey(f.n)));
  const all = [...custom, ...FOODS.filter((f) => !own.has(foodKey(f.n)))];
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const words = q.split(/\s+/);
  const exact = all
    .map((f) => {
      const name = f.n.toLowerCase();
      if (!words.every((w) => name.includes(w))) return null;
      const score = name.startsWith(q) ? 0 : tokens(name).some((t) => t.startsWith(words[0])) ? 1 : 2;
      return { f, score };
    })
    .filter(Boolean)
    .sort((a, b) => a.score - b.score || a.f.n.length - b.f.n.length)
    .map((x) => x.f);
  if (exact.length || q.length < 4) return exact;
  // Nothing matched: allow small typos per word (1 for short words, 2 for longer ones).
  return all.filter((f) => {
    const toks = tokens(f.n.toLowerCase());
    return words.every((w) => toks.some((t) => t.startsWith(w) || near(w, t.slice(0, Math.max(w.length, t.length)), w.length >= 6 ? 2 : 1)));
  });
}
