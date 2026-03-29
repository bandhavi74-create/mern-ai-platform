import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth';
import userService from '../../services/userService';

const schema = yup.object({
  firstName: yup.string().trim().min(2).max(50).required('First name is required'),
  lastName:  yup.string().trim().min(2).max(50).required('Last name is required'),
  profilePicture: yup.string().url('Must be a valid URL').nullable().notRequired(),
});

const UserProfile = () => {
  const { user, updateUser } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      firstName:      user?.firstName      ?? '',
      lastName:       user?.lastName       ?? '',
      profilePicture: user?.profilePicture ?? '',
    },
  });

  const onSubmit = async (data) => {
    setIsLoading(true);
    try {
      const updated = await userService.updateProfile(data);
      updateUser(updated.user);
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="card max-w-lg space-y-5">
      <h2 className="text-lg font-semibold text-gray-900">Profile</h2>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="firstName" className="mb-1 block text-sm font-medium text-gray-700">
              First name
            </label>
            <input
              id="firstName"
              type="text"
              className={`input ${errors.firstName ? 'input-error' : ''}`}
              {...register('firstName')}
            />
            {errors.firstName && (
              <p className="mt-1 text-xs text-red-600">{errors.firstName.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="lastName" className="mb-1 block text-sm font-medium text-gray-700">
              Last name
            </label>
            <input
              id="lastName"
              type="text"
              className={`input ${errors.lastName ? 'input-error' : ''}`}
              {...register('lastName')}
            />
            {errors.lastName && (
              <p className="mt-1 text-xs text-red-600">{errors.lastName.message}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium text-gray-700">
            Email address
          </label>
          <input
            id="email"
            type="email"
            disabled
            value={user?.email ?? ''}
            className="input cursor-not-allowed bg-gray-50 text-gray-400"
          />
          <p className="mt-1 text-xs text-gray-400">Email cannot be changed.</p>
        </div>

        <div>
          <label htmlFor="profilePicture" className="mb-1 block text-sm font-medium text-gray-700">
            Profile picture URL
          </label>
          <input
            id="profilePicture"
            type="url"
            placeholder="https://example.com/avatar.jpg"
            className={`input ${errors.profilePicture ? 'input-error' : ''}`}
            {...register('profilePicture')}
          />
          {errors.profilePicture && (
            <p className="mt-1 text-xs text-red-600">{errors.profilePicture.message}</p>
          )}
        </div>

        <button type="submit" disabled={isLoading || !isDirty} className="btn-primary">
          {isLoading ? 'Saving…' : 'Save changes'}
        </button>
      </form>
    </div>
  );
};

export default UserProfile;
