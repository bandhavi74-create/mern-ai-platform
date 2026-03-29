const sizeMap = {
  sm: 'h-4 w-4 border-2',
  md: 'h-8 w-8 border-2',
  lg: 'h-12 w-12 border-4',
};

const LoadingSpinner = ({ size = 'md', className = '' }) => (
  <div
    role="status"
    aria-label="Loading"
    className={`animate-spin rounded-full border-primary-600 border-t-transparent ${
      sizeMap[size]
    } ${className}`}
  />
);

export default LoadingSpinner;
