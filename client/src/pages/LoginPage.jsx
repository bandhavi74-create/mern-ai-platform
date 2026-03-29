import LoginForm from '../components/Auth/LoginForm';

const Feature = ({ icon, title, desc }) => (
  <div className="flex items-start gap-3">
    <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-white/10">
      {icon}
    </div>
    <div>
      <p className="text-sm font-semibold text-white">{title}</p>
      <p className="mt-0.5 text-xs text-blue-200">{desc}</p>
    </div>
  </div>
);

const LoginPage = () => (
  <div className="flex min-h-screen">
    {/* ── Left branding panel (hidden on mobile) ── */}
    <div className="relative hidden overflow-hidden lg:flex lg:w-[45%] flex-col justify-between bg-gradient-to-br from-[#0f2460] via-[#1a48c8] to-primary-500 p-12">
      {/* Decorative blobs */}
      <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-white/5 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -right-20 h-72 w-72 rounded-full bg-white/5 blur-2xl" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.03]" />

      {/* Logo row */}
      <div className="relative z-10 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/20 backdrop-blur">
          <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
          </svg>
        </div>
        <span className="text-lg font-bold text-white">AI Platform</span>
      </div>

      {/* Centre hero text + features */}
      <div className="relative z-10 space-y-8">
        <div>
          <h2 className="text-4xl font-bold leading-tight text-white">
            Intelligence at<br />your fingertips
          </h2>
          <p className="mt-3 text-base leading-relaxed text-blue-200">
            Harness cutting-edge AI to supercharge your productivity.
          </p>
        </div>
        <div className="space-y-4">
          <Feature
            icon={
              <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            }
            title="Smart Conversations"
            desc="Context-aware AI chat with memory and reasoning"
          />
          <Feature
            icon={
              <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            }
            title="Document Intelligence"
            desc="Analyze and extract insights from your files"
          />
          <Feature
            icon={
              <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
              </svg>
            }
            title="Enterprise Security"
            desc="End-to-end encryption and role-based access"
          />
        </div>
      </div>

      {/* Bottom tagline */}
      <p className="relative z-10 text-xs text-blue-300">
        Trusted by teams building the future with AI
      </p>
    </div>

    {/* ── Right form panel ── */}
    <div className="flex flex-1 flex-col items-center justify-center bg-white px-6 py-12">
      <LoginForm />
    </div>
  </div>
);

export default LoginPage;
