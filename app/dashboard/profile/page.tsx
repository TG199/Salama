'use client';

import { useEffect, useState } from 'react';

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      setUser(JSON.parse(userStr));
    }
  }, []);

  if (!user) return null;

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        {/* Profile Header */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 mb-6">
          <div className="flex items-center">
            <div className="w-20 h-20 bg-hospital-blue-500 rounded-full flex items-center justify-center">
              <span className="text-3xl font-bold text-white">{user.name.charAt(0)}</span>
            </div>
            <div className="ml-6">
              <h2 className="text-2xl font-bold text-gray-900">{user.name}</h2>
              <p className="text-gray-500">{user.email}</p>
            </div>
          </div>
        </div>

        {/* Coming Soon Message */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-8 text-center">
          <svg className="mx-auto h-16 w-16 text-blue-500 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Profile Management Coming Soon</h3>
          <p className="text-gray-600">
            Edit profile, change password, and settings will be available in the next module!
          </p>
        </div>
      </div>
    </div>
  );
}