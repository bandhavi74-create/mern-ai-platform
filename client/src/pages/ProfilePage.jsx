import { NavLink } from 'react-router-dom';
import UserProfile from '../components/User/UserProfile';
import { ROUTES } from '../utils/constants';

const navLinks = [
  { to: ROUTES.DASHBOARD, label: 'Home' },
  { to: ROUTES.PROFILE,   label: 'Profile' },
  { to: ROUTES.SETTINGS,  label: 'Settings' },
];

const ProfilePage = () => (
  <div className="mx-auto max-w-5xl px-4 py-8">
    <nav className="mb-6 flex gap-4 border-b border-gray-200 pb-3">
      {navLinks.map(({ to, label }) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            `text-sm font-medium pb-3 border-b-2 -mb-3 transition ${
              isActive
                ? 'border-primary-600 text-primary-700'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`
          }
        >
          {label}
        </NavLink>
      ))}
    </nav>

    <UserProfile />
  </div>
);

export default ProfilePage;
