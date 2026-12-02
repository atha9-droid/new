import { Link } from 'react-router-dom';

function LegalShell({
  eyebrow,
  title,
  updated,
  children,
}: {
  eyebrow: string;
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
      <div className="border-b border-[#262635] pb-8 space-y-3">
        <p className="text-[13px] uppercase tracking-[0.2em] text-[#A78BFA] font-semibold">
          {eyebrow}
        </p>
        <h1 className="font-display text-[32px] sm:text-[44px] font-bold text-white tracking-tight leading-tight">
          {title}
        </h1>
        <p className="text-sm text-[#9CA3AF]">Last Updated: {updated}</p>
      </div>
      <div className="space-y-8 text-base text-[#CBD5E1] leading-relaxed">{children}</div>
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <LegalShell eyebrow="Legal" title="Privacy Policy" updated="December 2026">
      <section className="space-y-3">
        <h2 className="font-display text-[22px] sm:text-[26px] font-bold text-white">
          1. Information We Collect
        </h2>
        <p>
          ZanFest collects only the information necessary to provide technology recommendations,
          saved product shortlists, custom PC build storage, and secure account authentication. When
          you create an account, we store your name, email address, securely hashed password, saved
          product IDs, and custom PC build configurations.
        </p>
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-[22px] sm:text-[26px] font-bold text-white">
          2. How We Use Recommendation Prompts
        </h2>
        <p>
          Natural-language prompts submitted to the AI Tech Recommender are processed through our
          secure backend to extract structured requirements (budget in INR, device category, usage,
          and hardware priorities). We do not sell personal search histories to third-party data
          brokers.
        </p>
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-[22px] sm:text-[26px] font-bold text-white">
          3. Direct Outbound Retailer Links
        </h2>
        <p>
          ZanFest provides clean, direct universal links to supported Indian retailers — Amazon
          India and Flipkart — without tracking parameters or intermediary redirect systems. Once
          you navigate to an external retailer page, that retailer&apos;s own privacy policy governs
          your browsing session.
        </p>
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-[22px] sm:text-[26px] font-bold text-white">
          4. Session Security &amp; Account Deletion
        </h2>
        <p>
          Authenticated sessions use HTTP-only cookies to protect your account against client-side
          script access. You may update your profile details on your{' '}
          <Link to="/profile" className="text-[#60A5FA] hover:underline">
            Profile page
          </Link>{' '}
          or request data export and account deletion at any time through our{' '}
          <Link to="/contact" className="text-[#60A5FA] hover:underline">
            Contact page
          </Link>
          .
        </p>
      </section>
    </LegalShell>
  );
}

export function TermsPage() {
  return (
    <LegalShell eyebrow="Legal" title="Terms and Conditions" updated="December 2026">
      <section className="space-y-3">
        <h2 className="font-display text-[22px] sm:text-[26px] font-bold text-white">
          1. Informational Purpose
        </h2>
        <p>
          ZanFest provides technology recommendations, PC compatibility checks, digital calculators,
          and retailer price comparisons for informational purposes in the Indian market (INR ₹).
          Final pricing, warranty terms, shipping charges, and stock availability are determined
          exclusively by Amazon India or Flipkart at checkout.
        </p>
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-[22px] sm:text-[26px] font-bold text-white">
          2. Compatibility &amp; Estimates
        </h2>
        <p>
          Our PC Builder validates hardware compatibility using published manufacturer dimensions,
          socket specs, and TDP ratings. Digital tools such as the FPS Estimator and Bottleneck
          Estimator clearly distinguish between measured hardware benchmark indices and algorithmic
          estimates. Always verify physical cabinet clearances and BIOS requirements before
          assembly.
        </p>
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-[22px] sm:text-[26px] font-bold text-white">
          3. Accuracy &amp; Data Sources
        </h2>
        <p>
          Listings are clearly labeled by data source and verification timestamp. ZanFest never
          fabricates live retailer inventory; unconfigured official retailer APIs remain explicitly
          marked Disconnected until authorized credentials are active.
        </p>
      </section>
    </LegalShell>
  );
}
