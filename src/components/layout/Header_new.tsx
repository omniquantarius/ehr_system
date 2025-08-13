'use client';

import { Menu, Bell, Search, User, LogOut, Shield } from 'lucide-react';
import { useSession, signOut } from 'next-auth/react';
import { useState } from 'react';

interface HeaderProps {
  setSidebarOpen: (open: boolean) => void;
  activePage: string;
}

const pageTitle = {
  dashboard: 'Dashboard',
  patients: 'Patient Management',
  appointments: 'Appointment Scheduling',
  records: 'Medical Records',
  prescriptions: 'Prescription Management',
};

export default function Header({ setSidebarOpen, activePage }: HeaderProps) {
  const { data: session } = useSession();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleSignOut = async () => {
    await signOut({ callbackUrl: '/auth/signin' });
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'SUPER_ADMIN': return 'bg-purple-100 text-purple-800';
      case 'PHYSICIAN': return 'bg-blue-100 text-blue-800';
      case 'NURSE': return 'bg-green-100 text-green-800';
      case 'ADMIN_STAFF': return 'bg-gray-100 text-gray-800';
      case 'PATIENT': return 'bg-yellow-100 text-yellow-800';
      case 'AUDITOR': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b border-secondary-200 bg-white px-4 shadow-sm sm:gap-x-6 sm:px-6 lg:px-8">
      {/* Mobile menu button */}
      <button
        type="button"
        className="-m-2.5 p-2.5 text-secondary-700 lg:hidden focus:outline-none focus:ring-2 focus:ring-primary-500 rounded-md"
        onClick={() => setSidebarOpen(true)}
      >
        <span className="sr-only">Open sidebar</span>
        <Menu className="h-6 w-6" aria-hidden="true" />
      </button>

      {/* Separator */}
      <div className="h-6 w-px bg-secondary-200 lg:hidden" aria-hidden="true" />

      {/* Page title and security indicator */}
      <div className="flex flex-1 items-center gap-x-4 self-stretch lg:gap-x-6">
        <div className="flex items-center gap-x-3">
          <h1 className="text-xl font-semibold text-secondary-900">
            {pageTitle[activePage as keyof typeof pageTitle] || 'MedFlow EHR'}
          </h1>
          <div className="flex items-center">
            <Shield className="h-4 w-4 text-green-500" />
            <span className="ml-1 text-xs text-green-600 font-medium">Secured</span>
          </div>
        </div>

        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <Search className="h-5 w-5 text-secondary-400" aria-hidden="true" />
          </div>
          <input
            type="text"
            placeholder="Search patients, records..."
            className="block w-full rounded-md border-0 py-1.5 pl-10 pr-3 text-secondary-900 shadow-sm ring-1 ring-inset ring-secondary-300 placeholder:text-secondary-400 focus:ring-2 focus:ring-inset focus:ring-primary-600 sm:text-sm sm:leading-6"
          />
        </div>
      </div>

      {/* Right section */}
      <div className="flex items-center gap-x-4 lg:gap-x-6">
        {/* Notifications */}
        <button
          type="button"
          className="-m-2.5 p-2.5 text-secondary-400 hover:text-secondary-500 relative"
        >
          <span className="sr-only">View notifications</span>
          <Bell className="h-6 w-6" aria-hidden="true" />
          <span className="absolute top-1 right-1 block h-2 w-2 rounded-full bg-red-400 ring-1 ring-white"></span>
        </button>

        {/* Separator */}
        <div className="hidden lg:block lg:h-6 lg:w-px lg:bg-secondary-200" aria-hidden="true" />

        {/* User menu */}
        <div className="relative">
          <button
            type="button"
            className="-m-1.5 flex items-center p-1.5 focus:outline-none focus:ring-2 focus:ring-primary-500 rounded-lg"
            onClick={() => setShowUserMenu(!showUserMenu)}
          >
            <span className="sr-only">Open user menu</span>
            <div className="flex items-center gap-x-3">
              <div className="hidden lg:flex lg:flex-col lg:items-end lg:leading-6">
                <span className="text-sm font-semibold text-secondary-900">
                  {session?.user?.name || 'User'}
                </span>
                <span className="text-xs text-secondary-500">
                  {session?.user?.email}
                </span>
              </div>
              <div className="h-8 w-8 rounded-full bg-primary-600 flex items-center justify-center">
                <User className="h-5 w-5 text-white" />
              </div>
            </div>
          </button>

          {/* Dropdown menu */}
          {showUserMenu && (
            <div className="origin-top-right absolute right-0 mt-2 w-72 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-50">
              <div className="py-1">
                {/* User info */}
                <div className="px-4 py-3 border-b border-gray-100">
                  <p className="text-sm font-medium text-gray-900">
                    {session?.user?.name}
                  </p>
                  <p className="text-sm text-gray-500">
                    {session?.user?.email}
                  </p>
                  {session?.user?.role && (
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium mt-2 ${getRoleBadgeColor(session.user.role)}`}>
                      {session.user.role.replace('_', ' ')}
                    </span>
                  )}
                </div>

                {/* Permissions */}
                {session?.user?.permissions && session.user.permissions.length > 0 && (
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="text-xs font-medium text-gray-700 mb-2">Permissions:</p>
                    <div className="flex flex-wrap gap-1">
                      {session.user.permissions.slice(0, 3).map((permission) => (
                        <span
                          key={permission}
                          className="inline-flex items-center px-2 py-1 rounded text-xs bg-blue-50 text-blue-700"
                        >
                          {permission.replace(/_/g, ' ').toLowerCase()}
                        </span>
                      ))}
                      {session.user.permissions.length > 3 && (
                        <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-gray-50 text-gray-700">
                          +{session.user.permissions.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="py-1">
                  <button
                    onClick={handleSignOut}
                    className="w-full text-left px-4 py-2 text-sm text-red-700 hover:bg-red-50 flex items-center"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign out
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Close dropdown when clicking outside */}
      {showUserMenu && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowUserMenu(false)}
        />
      )}
    </div>
  );
}
