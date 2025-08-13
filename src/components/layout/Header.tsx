'use client';

import { Menu, Bell, Search, User, LogOut, Shield, Check, X } from 'lucide-react';
import { useSession, signOut } from 'next-auth/react';
import { useState } from 'react';
import { useNotifications } from '@/context/NotificationsContext';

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
  const [showNotifications, setShowNotifications] = useState(false);
  const { notifications = [], unreadCount = 0, markAllAsRead, markAsRead, removeNotification } = useNotifications();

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
        <div className="relative">
          <button
            type="button"
            className="-m-2.5 p-2.5 text-secondary-400 hover:text-secondary-500 relative focus:outline-none focus:ring-2 focus:ring-primary-500 rounded-md"
            onClick={() => setShowNotifications(v => !v)}
            aria-haspopup="dialog"
            aria-expanded={showNotifications}
            aria-controls="notifications-panel"
          >
            <span className="sr-only">View notifications</span>
            <Bell className="h-6 w-6" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[0.75rem] h-3 px-0.5 rounded-full bg-red-500 text-[10px] text-white flex items-center justify-center">{unreadCount}</span>
            )}
          </button>
          {showNotifications && (
            <div
              id="notifications-panel"
              role="dialog"
              aria-label="Notifications"
              className="absolute right-0 mt-2 w-96 max-h-[28rem] overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg z-50 flex flex-col"
            >
              <div className="flex items-center justify-between px-4 py-2 border-b bg-gray-50">
                <span className="text-sm font-medium text-gray-700">Notifications</span>
                <div className="flex gap-2">
                  {unreadCount > 0 && (
                    <button
                      onClick={() => markAllAsRead?.()}
                      className="text-xs text-blue-600 hover:underline"
                    >Mark all read</button>
                  )}
                  <button
                    onClick={() => setShowNotifications(false)}
                    className="text-xs text-gray-500 hover:text-gray-700"
                    aria-label="Close notifications"
                  >✕</button>
                </div>
              </div>
              <ul className="flex-1 overflow-auto divide-y divide-gray-100" aria-live="polite">
                {notifications.length === 0 && (
                  <li className="p-6 text-sm text-gray-500 text-center">No notifications</li>
                )}
                {notifications.map((n: any) => (
                  <li key={n.id} className="p-4 hover:bg-gray-50 focus-within:bg-gray-50 outline-none">
                    <div className="flex items-start gap-3">
                      <span className={`mt-1 h-2 w-2 rounded-full ${n.read ? 'bg-gray-300' : 'bg-blue-500'}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-500">
                          {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                        <p className="text-sm font-medium text-gray-800">{n.title}</p>
                        <p className="text-sm text-gray-600 line-clamp-3">{n.message}</p>
                        <div className="mt-2 flex gap-2">
                          {!n.read && (
                            <button
                              onClick={() => markAsRead?.(n.id)}
                              className="inline-flex items-center gap-1 rounded border border-gray-200 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100"
                            ><Check className="h-3 w-3"/>Read</button>
                          )}
                          <button
                            onClick={() => removeNotification?.(n.id)}
                            className="inline-flex items-center gap-1 rounded border border-gray-200 px-2 py-1 text-xs text-gray-500 hover:bg-red-50 hover:text-red-600"
                          ><X className="h-3 w-3"/>Dismiss</button>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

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
                  <a
                    href="/security-test"
                    className="w-full text-left px-4 py-2 text-sm text-blue-700 hover:bg-blue-50 flex items-center"
                  >
                    <Shield className="h-4 w-4 mr-2" />
                    Security Test Suite
                  </a>
                  <a
                    href="/secure-patients"
                    className="w-full text-left px-4 py-2 text-sm text-purple-700 hover:bg-purple-50 flex items-center"
                  >
                    <Shield className="h-4 w-4 mr-2" />
                    Secure Patient Demo
                  </a>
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
    {(showUserMenu || showNotifications) && (
        <div
          className="fixed inset-0 z-40"
      onClick={() => { setShowUserMenu(false); setShowNotifications(false); }}
        />
      )}
    </div>
  );
}
