export const properties = [
  {
    id: 'detached-family-home', featured: true, market: 'sale', sample: true, type: 'house', title: 'Detached family home',
    image: 'detached-home.webp', alt: 'Detached homes along a landscaped residential street',
  },
  {
    id: 'high-rise-residence', market: 'sale', sample: true, type: 'condo', title: 'High-rise residence',
    image: 'high-rise.webp', alt: 'Contemporary high-rise facades viewed from the street',
  },
  {
    id: 'furnished-residence', featured: true, market: 'lease', sample: true, type: 'condo', title: 'Furnished residence',
    image: 'furnished-residence.webp', alt: 'Furnished dining room with a timber table and tall windows',
  },
  {
    id: 'modern-home', market: 'lease', sample: true, type: 'house', title: 'Modern home',
    image: 'modern-home.webp', alt: 'Modern detached house with timber accents and a front lawn',
  },
];

// Illustrative values for reviewing the layout on a local server only.
// Keep confirmed facts on the property records above.
if (['127.0.0.1', 'localhost', '[::1]'].includes(new URL(import.meta.url).hostname)) {
  const examples = {
    'detached-family-home': { location: 'Quezon City', area: '210 m²', price: '₱18,500,000' },
    'high-rise-residence': { location: 'Makati City', area: '86 m²', price: '₱12,800,000' },
    'furnished-residence': { location: 'Taguig City', area: '72 m²', price: '₱65,000 / month' },
    'modern-home': { location: 'Pasig City', area: '165 m²', price: '₱90,000 / month' },
  };
  for (const item of properties) {
    if (item.sample && !item.location && !item.area && !item.price) Object.assign(item, examples[item.id]);
  }
}

export const project = {
  id: 'construction', sample: true, title: 'Construction project', image: 'construction.webp',
  alt: 'Cranes and buildings under construction at dusk',
};

export const services = [
  {
    id: 'construction', title: 'Construction',
    description: 'For a new build, start with the site, the space you need, and the scope you have in mind.',
  },
  {
    id: 'renovation', title: 'Renovation',
    description: 'For an existing space, tell us what you want to change and how you use the space today.',
  },
];
