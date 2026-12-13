import { Link } from "react-router";
import ScoreCircle from "./ScoreCircle";

const FEATURES = [
  {
    badge: "ATS Ready",
    badgeClass: "bg-badge-green text-badge-green-text",
    title: "ATS Compatibility Score",
    description:
      "Measure how well your resume matches the target job description and passes Applicant Tracking Systems before a recruiter ever sees it.",
  },
  {
    badge: "Deep Review",
    badgeClass: "bg-badge-yellow text-badge-yellow-text",
    title: "Section-by-Section Insights",
    description:
      "Get clear 0–100 ratings and actionable explanations across Tone & Style, Content, Structure, and Skills.",
  },
  {
    badge: "Organized",
    badgeClass: "bg-light-blue-200 text-dark-200",
    title: "Track Every Application",
    description:
      "Keep your tailored resume versions, PDF previews, and AI feedback organized in one clean dashboard.",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Upload Your Resume",
    description:
      "Drop your PDF resume and paste the company name, job title, and job description you are targeting.",
  },
  {
    step: "02",
    title: "Get AI-Powered Analysis",
    description:
      "Resumind converts your resume, evaluates ATS alignment, and scores every section with concrete tips.",
  },
  {
    step: "03",
    title: "Refine & Apply with Confidence",
    description:
      "Review your resume side-by-side with improvement suggestions and apply knowing your resume stands out.",
  },
];

const LandingPage = () => {
  return (
    <div className="bg-[url('/images/bg-main.svg')] bg-cover min-h-screen flex flex-col">
      {/* Navbar */}
      <header className="pt-8 px-4">
        <nav className="navbar shadow-sm">
          <Link to="/">
            <p className="text-2xl font-bold text-gradient">RESUMIND</p>
          </Link>

          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-dark-200">
            <a href="#features" className="hover:text-black transition">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-black transition">
              How It Works
            </a>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/auth"
              className="text-sm font-semibold text-dark-200 hover:text-black px-4 py-2 transition"
            >
              Log In
            </Link>
            <Link
              to="/auth?mode=register"
              className="primary-button w-fit px-5 py-2.5 text-sm font-semibold text-center"
            >
              Get Started
            </Link>
          </div>
        </nav>
      </header>

      <main className="flex-1 !pt-0">
        {/* Section 1: Hero */}
        <section className="main-section !pt-16 pb-16">
          <div className="page-heading">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/90 border border-light-blue-200 text-sm font-medium text-dark-200 shadow-xs">
              AI-Powered Resume &amp; ATS Analyzer
            </span>
            <h1>Smart Feedback for Your Dream Job</h1>
            <h2 className="max-w-2xl !text-xl md:!text-2xl font-normal">
              Upload your resume and target job description to get an instant
              ATS score, section-by-section ratings, and actionable tips to land
              more interviews.
            </h2>

            <div className="flex flex-wrap items-center justify-center gap-4 mt-2">
              <Link
                to="/auth?mode=register"
                className="primary-button w-fit px-8 py-3.5 text-lg font-semibold primary-gradient-hover transition"
              >
                Analyze My Resume
              </Link>
              <Link
                to="/auth"
                className="px-8 py-3.5 rounded-full bg-white text-dark-200 font-semibold text-lg border border-gray-200 hover:bg-gray-50 transition shadow-xs"
              >
                Log In
              </Link>
            </div>
          </div>

          {/* Visual Preview Card */}
          <div className="gradient-border w-full max-w-4xl mt-6 shadow-sm">
            <div className="bg-white rounded-2xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-8">
              <div className="flex flex-col gap-3 text-left max-w-md">
                <span className="text-xs font-semibold uppercase tracking-wider text-dark-200">
                  Sample Resume Review
                </span>
                <h3 className="text-2xl font-bold text-black">
                  Senior Frontend Engineer
                </h3>
                <p className="text-sm text-dark-200 leading-relaxed">
                  Strong action verbs and clear project impact. Add 3 role
                  keywords from the job description to boost your ATS match.
                </p>
                <div className="flex flex-wrap gap-2 mt-1">
                  <span className="score-badge bg-badge-green text-badge-green-text text-xs font-semibold px-3 py-1">
                    ATS: 88/100
                  </span>
                  <span className="score-badge bg-badge-green text-badge-green-text text-xs font-semibold px-3 py-1">
                    Structure: 84/100
                  </span>
                  <span className="score-badge bg-badge-yellow text-badge-yellow-text text-xs font-semibold px-3 py-1">
                    Skills: 76/100
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-center gap-2 shrink-0">
                <ScoreCircle score={85} />
                <span className="text-xs font-medium text-dark-200">
                  Overall Score
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Features */}
        <section id="features" className="main-section !pt-8 pb-16">
          <div className="text-center max-w-2xl flex flex-col gap-3">
            <h2 className="!text-4xl font-bold !text-black">
              Everything You Need to Stand Out
            </h2>
            <p className="text-dark-200 text-lg">
              Built to give you honest, structured feedback tailored to each job
              you apply for.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-6xl">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="gradient-border h-full">
                <div className="bg-white rounded-2xl p-6 h-full flex flex-col gap-4">
                  <span
                    className={`score-badge w-fit text-xs font-semibold px-3 py-1 ${feature.badgeClass}`}
                  >
                    {feature.badge}
                  </span>
                  <h3 className="text-xl font-bold text-black">
                    {feature.title}
                  </h3>
                  <p className="text-dark-200 text-sm leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 3: How It Works + CTA */}
        <section id="how-it-works" className="main-section !pt-8 pb-20">
          <div className="text-center max-w-2xl flex flex-col gap-3">
            <h2 className="!text-4xl font-bold !text-black">How It Works</h2>
            <p className="text-dark-200 text-lg">
              Three simple steps from PDF upload to actionable feedback.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-6xl">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="bg-white/95 rounded-2xl p-6 border border-light-blue-200 shadow-xs flex flex-col gap-3"
              >
                <span className="text-3xl font-bold text-gradient">
                  {item.step}
                </span>
                <h3 className="text-xl font-bold text-black">{item.title}</h3>
                <p className="text-dark-200 text-sm leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>

          <div className="gradient-border w-full max-w-4xl mt-6">
            <div className="bg-white rounded-2xl p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
              <div className="flex flex-col gap-2">
                <h3 className="text-2xl md:text-3xl font-bold text-black">
                  Ready to check your resume score?
                </h3>
                <p className="text-dark-200">
                  Create your free account and get your first AI review in
                  seconds.
                </p>
              </div>
              <Link
                to="/auth?mode=register"
                className="primary-button w-fit px-8 py-3.5 text-base font-semibold shrink-0"
              >
                Get Started Free
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white/85 backdrop-blur-sm border-t border-gray-200/80 py-8 px-6">
        <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <Link to="/">
              <span className="text-xl font-bold text-gradient">RESUMIND</span>
            </Link>
            <span className="text-sm text-dark-200">
              Smart feedback for your dream job.
            </span>
          </div>

          <div className="flex items-center gap-6 text-sm font-medium text-dark-200">
            <a href="#features" className="hover:text-black transition">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-black transition">
              How It Works
            </a>
            <Link to="/auth" className="hover:text-black transition">
              Log In
            </Link>
            <Link to="/auth?mode=register" className="hover:text-black transition">
              Sign Up
            </Link>
          </div>

          <p className="text-xs text-dark-200">
            &copy; {new Date().getFullYear()} Resumind. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
