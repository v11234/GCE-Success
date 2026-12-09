export const siteConfig = {
  name: "GCE Success",
  tagline: "Learn. Practise. Improve.",
  description:
    "GCE Success gives students in Cameroon the tools they need to prepare for Ordinary Level and Advanced Level examinations through past questions, interactive practice, timed mock examinations, and personalized AI-powered learning.",
  currency: "XAF",
  timezone: "Africa/Douala",
  country: "Cameroon",
  supportEmail: "support@gcesuccess.cm",
  navLinks: [
    { href: "/features", label: "Features" },
    { href: "/how-it-works", label: "How It Works" },
    { href: "/pricing", label: "Pricing" },
    { href: "/about", label: "About" },
    { href: "/faq", label: "FAQ" },
  ],
  footerLinks: {
    platform: [
      { href: "/features", label: "Features" },
      { href: "/how-it-works", label: "How It Works" },
      { href: "/pricing", label: "Pricing" },
      { href: "/faq", label: "FAQ" },
    ],
    company: [
      { href: "/about", label: "About GCE Success" },
      { href: "/contact", label: "Contact" },
    ],
    legal: [
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/terms", label: "Terms & Conditions" },
    ],
  },
} as const;
