export const SITE = {
  name: "AARVEX",
  tagline: "POWER YOUR NEXT EXPERIENCE.",
  description: "Premium gadgets and tech accessories for Bangladesh.",
  freeDeliveryOver: 3000,
} as const;

export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/categories", label: "Categories" },
  { href: "/shop?sort=newest", label: "New Arrivals" },
  { href: "/deals", label: "Deals" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

export const HOME_CATEGORIES: { slug: string; label: string }[] = [
  { slug: "headphones", label: "Headphones" },
  { slug: "earbuds", label: "Earbuds" },
  { slug: "keyboards", label: "Keyboards" },
  { slug: "mice", label: "Mice" },
  { slug: "speakers", label: "Speakers" },
  { slug: "smart-gadgets", label: "Smart gadgets" },
];

export const FOOTER_LINKS = {
  Shop: [
    { href: "/categories", label: "Categories" },
    { href: "/shop?sort=newest", label: "New arrivals" },
    { href: "/deals", label: "Deals" },
  ],
  Support: [
    { href: "/contact", label: "Contact us" },
    { href: "/faq", label: "FAQ" },
    { href: "/shipping-policy", label: "Shipping and delivery" },
    { href: "/return-policy", label: "Return and refund" },
  ],
  Company: [
    { href: "/about", label: "About AARVEX" },
  ],
} as const;
