export const serviceCatalog = [
  {
    name: 'Plan',
    slug: 'plan',
    legacyNames: ['Architectural Planning'],
    legacySlugs: ['architectural-planning'],
    description: 'Develop clear project plans and coordinate requirements before work begins.',
    heroDescriptionLead: 'Thoughtful planning. Beautifully executed spaces.',
    heroDescription: 'Every successful project begins with a well-structured plan. We transform your ideas into detailed architectural layouts, carefully coordinating space, functionality, design requirements, and project objectives. From initial concepts to execution-ready drawings, we ensure every detail is thoughtfully planned to bring your vision to life.',
  },
  {
    name: '3d modelling',
    slug: '3d-modelling',
    legacyNames: ['3D Modelling'],
    description: 'Explore proportions, materials, and spatial ideas before work begins on site.',
    heroDescriptionLead: 'Visualise before you build. Experience every detail.',
    heroDescription: 'Bring your architectural ideas to life through realistic 3D visualisations. We transform concepts into detailed digital models, allowing you to explore proportions, materials, textures, lighting, and spatial arrangements before construction begins. Experience your future space with clarity and confidence, where every detail is designed with purpose.',
  },
  {
    name: 'Interior',
    slug: 'interior',
    legacyNames: ['Interior Design'],
    legacySlugs: ['interior-design'],
    description: 'Thoughtful layouts, material palettes, lighting, and finishes shaped around how you live and work.',
    heroDescriptionLead: 'Spaces that reflect your lifestyle. Designed with elegance.',
    heroDescription: 'We create thoughtfully curated interiors that balance aesthetics, comfort, and functionality. From spatial layouts and material selections to lighting, furniture, and finishing details, every element is carefully designed to reflect your personality and enhance the way you live and work. Transforming ordinary spaces into timeless experiences.',
  },
  {
    name: 'Landscaping',
    slug: 'landscaping',
    legacyNames: ['Landscape & Decor'],
    legacySlugs: ['landscape-decor'],
    description: 'Design balanced outdoor spaces that connect architecture with the landscape.',
    heroDescriptionLead: 'Nature meets design. Beautiful spaces come to life.',
    heroDescription: 'We design harmonious outdoor environments that seamlessly connect architecture with nature. From thoughtfully planned gardens and lush greenery to pathways, outdoor lighting, and landscape features, every element is carefully curated to create inviting, functional, and visually captivating spaces. Transforming outdoor areas into timeless natural experiences.',
  },
  {
    name: 'Art and interior decor',
    slug: 'art-interior-decor',
    description: 'Complete each space with considered artwork, furnishings, and finishing details.',
    heroDescriptionLead: 'The art of living. The beauty of every detail.',
    heroDescription: 'We bring spaces to life through thoughtfully curated artwork, elegant furnishings, and carefully selected decorative elements. From statement pieces and bespoke furniture to textures, accessories, and finishing touches, every detail is chosen to complement your interior and express your unique style. Creating harmonious spaces that reflect personality, sophistication, and timeless beauty.',
  },
  {
    name: 'Renovation',
    slug: 'renovation',
    legacyNames: ['Renovation & Fit-Out'],
    legacySlugs: ['renovation-fitout'],
    description: 'Rework existing spaces with practical improvements and a considered, cohesive finish.',
    heroDescriptionLead: 'Reimagining spaces. Renewing possibilities.',
    heroDescription: 'We transform existing spaces into beautiful, functional, and contemporary environments through thoughtful renovation and refined design. From layout improvements and material upgrades to lighting, finishes, and detailed interior enhancements, every aspect is carefully considered to bring new life to your space while preserving its character. Creating timeless spaces that feel fresh, inspiring, and uniquely yours.',
  },
];

export const serviceNames = serviceCatalog.map((service) => service.name);

export function getServiceName(serviceName) {
  return serviceCatalog.find((service) => service.name === serviceName || service.legacyNames?.includes(serviceName))?.name;
}

export function serviceSlug(serviceName) {
  return serviceCatalog.find((service) => service.name === serviceName)?.slug;
}