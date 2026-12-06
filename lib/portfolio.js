export const portfolioCategories = ['Interiors', 'Commercial', 'Renovation', 'Concepts'];

export function portfolioCategorySlug(category) {
  return portfolioCategories.find((item) => item.toLowerCase() === category?.toLowerCase())?.toLowerCase();
}