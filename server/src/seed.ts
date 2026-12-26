/** Demo catalogue. Designs are original placeholders: no crests, sponsors or official artwork. */
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { env } from './config/env.js';
import { Category, Club, Country, Product, Season } from './models/catalog.js';
import { Coupon, User } from './models/commerce.js';

const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const countries = [
  ['Nepal', 'NPL', 'AFC'], ['England', 'ENG', 'UEFA'], ['Spain', 'ESP', 'UEFA'], ['Italy', 'ITA', 'UEFA'],
  ['Germany', 'GER', 'UEFA'], ['France', 'FRA', 'UEFA'], ['Argentina', 'ARG', 'CONMEBOL'], ['Brazil', 'BRA', 'CONMEBOL'],
  ['Portugal', 'POR', 'UEFA'], ['Japan', 'JPN', 'AFC'], ['Netherlands', 'NED', 'UEFA'],
];
const clubs = [
  ['Manchester United', 'Premier League', 'England'], ['Liverpool', 'Premier League', 'England'], ['Arsenal', 'Premier League', 'England'],
  ['Real Madrid', 'La Liga', 'Spain'], ['Barcelona', 'La Liga', 'Spain'], ['AC Milan', 'Serie A', 'Italy'], ['Juventus', 'Serie A', 'Italy'],
  ['Bayern Munich', 'Bundesliga', 'Germany'], ['Paris Saint-Germain', 'Ligue 1', 'France'],
];

// team | season | type | category | price | was | pattern | colours | flags
// flags: F featured, T trending, R retro, N new, B best seller, L limited
const rows = `
Manchester United|2026/27|Home|A|3200|3800|solid|Red:#c8102e,White:#ffffff|FTNB
Liverpool|2026/27|Home|A|3200||pinstripes|Crimson:#a50021,Gold:#f6c453|FNB
Arsenal|2026/27|Away|B|2200|2600|chevron|Navy:#14213d,Mint:#8ff0c4|TN
Real Madrid|2026/27|Home|A|3400||solid|White:#f4f4f0,Gold:#c9a44c|FTB
Barcelona|2026/27|Home|A|3400|3900|stripes|Blue:#0b3d91,Claret:#8a1538|FTNB
Barcelona|2026/27|Third|C|1400|1800|gradient|Teal:#0f766e,Lime:#d7ff3f|N
AC Milan|2026/27|Home|B|2300||stripes|Red:#d00027,Black:#111111|T
Juventus|2026/27|Home|B|2300|2700|stripes|White:#f2f2f2,Black:#141414|B
Bayern Munich|2026/27|Home|A|3200||hoops|Red:#dc052d,Deep red:#8f0320|FN
Paris Saint-Germain|2026/27|Home|A|3300||sash|Navy:#0a1f44,Red:#da291c|TL
Argentina|2026|Home|A|3300|3900|stripes|Sky:#75aadb,White:#ffffff|FTBN
Brazil|2026|Home|A|3200||solid|Yellow:#f7d117,Green:#009c3b|FTB
Portugal|2026|Away|B|2100||sash|Cream:#efe9da,Green:#046a38|N
France|2026|Home|B|2200|2500|pinstripes|Royal:#1f3a93,White:#ffffff|T
Germany|2026|Home|B|2200||chevron|White:#f5f5f5,Black:#151515|
England|2026|Home|C|1500||solid|White:#fafafa,Navy:#1d2a57|B
Japan|2026|Home|A|3100||gradient|Indigo:#1b2a6b,Blue:#3c6fe0|FL
Nepal|2026|Home|A|2400|2800|halves|Crimson:#c1122f,Blue:#003893|FTNBL
Netherlands|1988|Home|Retro|2900||chevron|Orange:#f26a1b,White:#ffffff|FRL
Argentina|1986|Home|Retro|2900||stripes|Sky:#8cc4ea,White:#fdfdfd|RTB
Brazil|1970|Home|Retro|2700|3200|solid|Gold:#ffd84d,Green:#0b7a3b|R
Manchester United|1998/99|Home|Retro|3000||solid|Red:#b5121b,Black:#111111|FRB
AC Milan|1988/89|Home|Retro|2900||stripes|Red:#b80f22,Black:#0c0c0c|R
Arsenal|2003/04|Home|Retro|2800|3300|halves|Red:#c1121f,White:#f7f7f7|RL
France|1998|Home|Retro|2900||hoops|Blue:#20409a,Red:#d62828|R
Real Madrid|2001/02|Home|Retro|3000||solid|White:#f8f6ef,Black:#222222|RT
`.trim().split('\n').map((r) => r.split('|'));

export async function seed(reset = false) {
  if (reset) await Promise.all([Country, Club, Season, Category, Product, Coupon].map((m: any) => m.deleteMany({})));
  await Promise.all([Country, Club, Season, Category, Product, Coupon, User].map((m: any) => m.init()));
  if (!(await User.exists({ role: 'admin' }))) {
    if (await User.exists({ email: env.adminEmail })) throw new Error('ADMIN_EMAIL already belongs to a customer account');
    const password = env.adminPassword || randomBytes(9).toString('base64url');
    if (password.length < 8) throw new Error('ADMIN_PASSWORD needs at least 8 characters');
    await User.create({ name: 'Admin', email: env.adminEmail, role: 'admin', passwordHash: await bcrypt.hash(password, 12) });
    console.log(`Admin created: ${env.adminEmail}${env.adminPassword ? '' : `  password: ${password}  (shown once)`}`);
  }
  if (await Product.exists({})) return console.log('Catalogue already present. Use `npm run seed -- --reset` to replace it.');

  const countryDocs = await Country.insertMany(countries.map(([name, code, confederation]) => ({ name, slug: slug(name), code, confederation })));
  const country = new Map(countryDocs.map((d) => [d.name, d._id]));
  const clubDocs = await Club.insertMany(clubs.map(([name, league, c]) => ({ name, slug: slug(name), league, country: country.get(c) })));
  const club = new Map(clubDocs.map((d) => [d.name, d._id]));

  const seasonNames = [...new Set(rows.map((r) => r[1]))];
  const seasonDocs = await Season.insertMany(seasonNames.map((name) => ({
    name, slug: name.replace('/', '-'), startYear: Number(name.slice(0, 4)), isCurrent: name === '2026/27' || name === '2026',
  })));
  const season = new Map(seasonDocs.map((d) => [d.name, d._id]));

  const categoryDocs = await Category.insertMany([
    { name: 'Category A', slug: 'a', rank: 1, description: 'Premium quality: lightweight performance knit, heat-applied details and reinforced seams.' },
    { name: 'Category B', slug: 'b', rank: 2, description: 'Standard quality: comfortable polyester with stitched hems, made for regular wear.' },
    { name: 'Category C', slug: 'c', rank: 3, description: 'Budget-friendly: simple single-knit fabric with printed details.' },
    { name: 'Retro', slug: 'retro', rank: 4, description: 'Vintage-inspired cuts and colours that recall a historical season.' },
  ]);
  const category = new Map(categoryDocs.map((d) => [d.slug, d._id]));

  const sizeList = ['S', 'M', 'L', 'XL', 'XXL'];
  let i = 0;
  for (const [team, yr, type, cat, price, was, pattern, colours, flags] of rows) {
    const retro = flags.includes('R');
    const has = (f: string) => flags.includes(f);
    const name = `${team} ${yr} ${type} ${retro ? 'Retro ' : ''}Jersey`;
    await Product.create({
      name, slug: slug(name),
      club: club.get(team) ?? null, country: club.has(team) ? null : country.get(team),
      season: season.get(yr), category: category.get(cat.toLowerCase()), jerseyType: type as 'Home',
      gender: i % 9 === 5 ? 'Women' : i % 11 === 7 ? 'Kids' : i % 3 === 0 ? 'Men' : 'Unisex',
      collectionName: retro ? 'Retro Legends' : has('L') ? 'Limited Drop' : 'New Season',
      releaseYear: Number(yr.slice(0, 4)),
      description: `${retro ? 'A vintage-inspired shirt' : 'A supporter shirt'} in ${team} colours with a ${pattern} design. Demo listing with original placeholder artwork.`,
      material: cat === 'C' ? '100% polyester single knit' : retro ? 'Cotton-feel polyester, ribbed collar' : '100% recycled-style polyester mesh',
      authenticity: 'Demo product. Not an official or licensed club or federation item. Replace this text with the true source of each shirt before selling.',
      price: Number(price), originalPrice: was ? Number(was) : null,
      sizes: sizeList.map((size, n) => ({ size, stock: i === 14 ? 0 : (i * 3 + n * 5) % 11 + (has('L') ? 0 : 3) })),
      colors: colours.split(',').map((c) => { const [n, hex] = c.split(':'); return { name: n, hex }; }),
      pattern: pattern as 'solid',
      patches: retro ? [{ name: 'Heritage patch', price: 250 }] : [{ name: 'League patch (generic)', price: 200 }, { name: 'Champions patch (generic)', price: 300 }],
      sold: (i * 37) % 97 + (has('B') ? 100 : 0),
      isFeatured: has('F'), isTrending: has('T'), isRetro: retro, isNewArrival: has('N'), isBestSeller: has('B'), isLimited: has('L'),
    });
    i++;
  }
  await Coupon.create([{ code: 'WELCOME10', type: 'percent', value: 10, minSubtotal: 2000 }, { code: 'RETRO300', type: 'flat', value: 300, minSubtotal: 2900 }]);
  console.log(`Seeded ${rows.length} jerseys.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  await mongoose.connect(env.mongoUri);
  await seed(process.argv.includes('--reset'));
  await mongoose.disconnect();
}
