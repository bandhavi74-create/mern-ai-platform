import { Link } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { ROUTES } from '../../utils/constants';

const ACTIONS = [
  {
    to: ROUTES.CHAT,
    label: 'AI Chat',
    description: 'Start a conversation with the AI assistant.',
    gradient: 'from-blue-500 to-primary-600',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
      </svg>
    ),
  },
  {
    to: ROUTES.GALLERY,
    label: 'Image Gallery',
    description: 'Generate and browse AI-created images.',
    gradient: 'from-violet-500 to-purple-600',
    bg: 'bg-violet-50',
    text: 'text-violet-700',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    to: ROUTES.PROFILE,
    label: 'Edit Profile',
    description: 'Update your name and profile picture.',
    gradient: 'from-emerald-500 to-teal-600',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
      </svg>
    ),
  },
  {
    to: ROUTES.SETTINGS,
    label: 'Settings',
    description: 'Manage password and account preferences.',
    gradient: 'from-orange-500 to-amber-500',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
];

const CAPABILITIES = [
  { label: 'Context-aware AI chat with memory' },
  { label: 'AI image generation from text prompts' },
  { label: 'Document upload & intelligent analysis' },
  { label: 'Role-based access & secure sessions' },
];

const ActionCard = ({ to, label, description, gradient, bg, text, icon }) => (
  <Link
    to={to}
    className="group relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
  >
    <div className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl ${bg} ${text} transition-transform duration-200 group-hover:scale-110`}>
      {icon}
    </div>
    <p className="font-semibold text-gray-900">{label}</p>
    <p className="mt-1 text-sm leading-relaxed text-gray-500">{description}</p>
    {/* Hover accent bar */}
    <div className={`absolute bottom-0 left-0 h-0.5 w-0 bg-gradient-to-r ${gradient} transition-all duration-300 group-hover:w-full`} />
  </Link>
);

const UserDashboard = () => {
  const { user } = useAuth();

  const initials = `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div>
      {/* ── Hero banner ── */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0f2460] via-[#1a48c8] to-primary-500 px-6 py-12 sm:px-10">
        {/* Decorative blobs */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/5 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-56 w-56 rounded-full bg-white/5 blur-2xl" />

        <div className="relative z-10 mx-auto flex max-w-5xl items-center justify-between gap-6">
          <div>
            <p className="text-sm font-medium text-blue-200">{greeting}</p>
            <h1 className="mt-1 text-3xl font-bold text-white sm:text-4xl">
              {user?.firstName} {user?.lastName}
            </h1>
            <p className="mt-2 text-blue-200">
              {user?.email}
              <span className="ml-2 inline-flex items-center rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold capitalize text-white backdrop-blur">
                {user?.role}
              </span>
            </p>
          </div>

          {/* Avatar */}
          {user?.profilePicture ? (
            <img
              src={user.profilePicture}
              alt={initials}
              className="hidden h-20 w-20 rounded-2xl object-cover ring-4 ring-white/20 sm:block"
            />
          ) : (
            <div className="hidden h-20 w-20 flex-shrink-0 items-center justify-center rounded-2xl bg-white/10 text-2xl font-bold text-white ring-4 ring-white/20 backdrop-blur sm:flex">
              {initials}
            </div>
          )}
        </div>
      </div>

      {/* ── Capability strip ── */}
      <div className="border-b border-gray-100 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap gap-x-6 gap-y-2 px-6 py-4 sm:px-10">
          {CAPABILITIES.map((c) => (
            <span key={c.label} className="flex items-center gap-1.5 text-xs text-gray-500">
              <span className="h-1.5 w-1.5 rounded-full bg-primary-500" />
              {c.label}
            </span>
          ))}
        </div>
      </div>

      {/* ── Main content ── */}
      <div className="mx-auto max-w-5xl px-6 py-8 sm:px-10">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900">What would you like to do?</h2>
          <p className="mt-1 text-sm text-gray-500">Choose a feature to get started.</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ACTIONS.map((a) => (
            <ActionCard key={a.to} {...a} />
          ))}
        </div>

        {/* ── Getting started tip ── */}
        <div className="mt-8 flex items-start gap-4 rounded-2xl border border-primary-100 bg-primary-50 p-5">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-700">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-primary-900">Get started with AI Chat</p>
            <p className="mt-0.5 text-sm text-primary-700">
              Ask questions, brainstorm ideas, or analyze documents — the AI assistant is ready when you are.
            </p>
            <Link
              to={ROUTES.CHAT}
              className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary-700 hover:text-primary-900"
            >
              Open AI Chat
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
