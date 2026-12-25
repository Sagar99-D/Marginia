import { useState } from 'react';
import { BookOpen, Highlighter, Search } from 'lucide-react';

interface LandingViewProps {
  onSignIn: () => void;
  signingIn: boolean;
  authError: string | null;
  showNewTabHint?: boolean;
}

export function LandingView({ onSignIn, signingIn, authError, showNewTabHint = false }: LandingViewProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex flex-col">
      <header className="w-full max-w-[1280px] mx-auto px-6 sm:px-10 h-16 flex items-center justify-between gap-8 border-b border-[#e4e7ec]">
        <a
          href="#top"
          className="font-serif text-xl font-semibold tracking-tight text-[#16181d] whitespace-nowrap shrink-0"
        >
          Marginia
        </a>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#525965]">
          <a href="#features" className="hover:text-[#16181d] transition-colors whitespace-nowrap shrink-0">
            Summaries
          </a>
          <a href="#features" className="hover:text-[#16181d] transition-colors whitespace-nowrap shrink-0">
            Highlights
          </a>
          <a href="#features" className="hover:text-[#16181d] transition-colors whitespace-nowrap shrink-0">
            Search
          </a>
          <a href="#features" className="hover:text-[#16181d] transition-colors whitespace-nowrap shrink-0">
            Recall
          </a>
        </nav>

        <button
          type="button"
          onClick={onSignIn}
          disabled={signingIn}
          className="px-4 py-2 text-sm font-medium text-white bg-[#1e3a5f] hover:bg-[#152b47] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e3a5f]"
        >
          {signingIn ? 'Signing in...' : 'Sign in'}
        </button>
      </header>

      <main id="top" className="flex-1 w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-12 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center py-2">
            <p className="text-xs font-medium tracking-wide text-[#525965] mb-4">
              Personal reading library · Cloud synced
            </p>
            <h1 className="font-serif text-[clamp(2.35rem,4.4vw,3.6rem)] font-semibold leading-[1.08] tracking-tight text-[#16181d] [text-wrap:balance] mb-6">
              Keep every book you read ready to recall.
            </h1>
            <p className="text-base sm:text-[17px] leading-[1.68] text-[#525965] max-w-[52ch] mb-8">
              Save concise summaries and numbered key points, highlight passages as you re-read, and search across
              your entire shelf by title, topic, or note whenever you need an idea again.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onSignIn}
                disabled={signingIn}
                className="px-6 py-3 text-sm font-medium text-white bg-[#1e3a5f] hover:bg-[#152b47] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e3a5f]"
              >
                {signingIn ? 'Connecting Google...' : 'Continue with Google'}
              </button>
              <span className="text-xs text-[#6e7684]">Private to your account</span>
            </div>

            {authError && (
              <div
                role="alert"
                className="mt-4 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-4 py-3 space-y-2"
              >
                <p className="leading-relaxed">{authError}</p>
                {showNewTabHint && (
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-xs font-semibold text-[#1e3a5f] hover:underline"
                  >
                    Open app in a new tab
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-6 min-h-[300px] lg:min-h-[440px]">
            <div className="relative h-full w-full overflow-hidden rounded-xl border border-[#e4e7ec] bg-[#e9ecee]">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/hero_reading_desk_1798205756962.jpg"
                  alt="Quiet wooden reading desk with an open linen book, yellow highlighter, and fountain pen by a daylight window"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full bg-gradient-to-br from-[#e7eaee] via-[#f2f4f7] to-[#dce1e7] flex flex-col items-center justify-center p-10 text-center">
                  <BookOpen className="w-10 h-10 text-[#1e3a5f]/70 mb-3" strokeWidth={1.5} />
                  <p className="font-serif text-xl text-[#16181d]">Your quiet reading archive</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <section
          id="features"
          className="mt-16 lg:mt-24 pt-10 border-t border-[#e4e7ec] grid grid-cols-1 md:grid-cols-3 gap-10"
        >
          <div>
            <div className="flex items-center gap-2 text-[#1e3a5f] mb-3">
              <BookOpen className="w-4 h-4" strokeWidth={1.75} />
              <span className="text-xs font-semibold tabular-nums">01. Summaries &amp; key points</span>
            </div>
            <h2 className="font-serif text-xl font-semibold text-[#16181d] mb-2">Structured for fast recall</h2>
            <p className="text-sm leading-relaxed text-[#525965]">
              Store the core narrative of each book alongside up to twelve numbered takeaways so you can refresh the
              essentials in minutes.
            </p>
          </div>

          <div>
            <div className="flex items-center gap-2 text-[#1e3a5f] mb-3">
              <Highlighter className="w-4 h-4" strokeWidth={1.75} />
              <span className="text-xs font-semibold tabular-nums">02. Interactive highlighting</span>
            </div>
            <h2 className="font-serif text-xl font-semibold text-[#16181d] mb-2">Mark sentences as you read</h2>
            <p className="text-sm leading-relaxed text-[#525965]">
              Select any line in a summary to highlight it in amber, mint, sky, or rose, and attach a short personal
              note for context.
            </p>
          </div>

          <div>
            <div className="flex items-center gap-2 text-[#1e3a5f] mb-3">
              <Search className="w-4 h-4" strokeWidth={1.75} />
              <span className="text-xs font-semibold tabular-nums">03. Instant search &amp; review</span>
            </div>
            <h2 className="font-serif text-xl font-semibold text-[#16181d] mb-2">Find any idea in seconds</h2>
            <p className="text-sm leading-relaxed text-[#525965]">
              Filter by topic or search across titles, authors, summaries, and saved highlights. Revisit older reads
              in the Recall view.
            </p>
          </div>
        </section>
      </main>

      <footer className="w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-6 border-t border-[#e4e7ec] flex items-center justify-between text-xs text-[#6e7684]">
        <span>Marginia</span>
        <span>Private book summaries, key points &amp; highlights</span>
      </footer>
    </div>
  );
}
