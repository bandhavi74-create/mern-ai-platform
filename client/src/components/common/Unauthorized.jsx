import { Link } from 'react-router-dom';
import { ROUTES } from '../../utils/constants';

const Unauthorized = () => (
  <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
    <span className="text-7xl font-extrabold text-red-200">403</span>
    <h1 className="text-2xl font-bold text-gray-800">Access Denied</h1>
    <p className="text-gray-500">
      You do not have permission to view this page.
    </p>
    <Link to={ROUTES.DASHBOARD} className="btn-primary mt-2">
      Go to Dashboard
    </Link>
  </div>
);

export default Unauthorized;
