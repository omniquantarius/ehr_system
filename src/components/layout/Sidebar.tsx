'use client';

import { Fragment } from 'react';
import { 
  Users, 
  Calendar, 
  FileText, 
  Pill, 
  BarChart3, 
  Menu,
  X,
  Home,
  Settings,
  LogOut
} from 'lucide-react';

interface SidebarProps {
  activePage: string;
  setActivePage: (page: string) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

const navigation = [
  { name: 'Dashboard', icon: BarChart3, key: 'dashboard' },
  { name: 'Patients', icon: Users, key: 'patients' },
  { name: 'Appointments', icon: Calendar, key: 'appointments' },
  { name: 'Medical Records', icon: FileText, key: 'records' },
  { name: 'Prescriptions', icon: Pill, key: 'prescriptions' },
];

export default function Sidebar({ activePage, setActivePage, sidebarOpen, setSidebarOpen }: SidebarProps) {
  return (
    <>
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" aria-hidden="true">
          <div 
            className="fixed inset-0 bg-secondary-600 bg-opacity-75"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 flex w-64 flex-col">
            <SidebarContent 
              activePage={activePage}
              setActivePage={setActivePage}
              setSidebarOpen={setSidebarOpen}
              mobile={true}
            />
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <div className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0">
        <SidebarContent 
          activePage={activePage}
          setActivePage={setActivePage}
          setSidebarOpen={setSidebarOpen}
          mobile={false}
        />
      </div>
    </>
  );
}

function SidebarContent({ 
  activePage, 
  setActivePage, 
  setSidebarOpen, 
  mobile 
}: {
  activePage: string;
  setActivePage: (page: string) => void;
  setSidebarOpen: (open: boolean) => void;
  mobile: boolean;
}) {
  const handleNavigation = (key: string) => {
    setActivePage(key);
    if (mobile) {
      setSidebarOpen(false);
    }
  };

  return (
    <div className="flex grow flex-col gap-y-5 overflow-y-auto bg-white border-r border-secondary-200 px-6">
      {/* Header */}
      <div className="flex h-16 shrink-0 items-center justify-between">
        <div className="flex items-center">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600">
            <Home className="h-5 w-5 text-white" />
          </div>
          <span className="ml-3 text-xl font-semibold text-secondary-900">
            MedFlow EHR
          </span>
        </div>
        {mobile && (
          <button
            type="button"
            className="lg:hidden text-secondary-400 hover:text-secondary-600"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex flex-1 flex-col">
        <ul role="list" className="flex flex-1 flex-col gap-y-7">
          <li>
            <ul role="list" className="-mx-2 space-y-1">
              {navigation.map((item) => {
                const isActive = activePage === item.key;
                return (
                  <li key={item.name}>
                    <button
                      onClick={() => handleNavigation(item.key)}
                      className={`
                        group flex gap-x-3 rounded-md p-2 text-sm leading-6 font-semibold w-full text-left
                        transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500
                        ${isActive 
                          ? 'bg-primary-50 text-primary-700 border-l-4 border-primary-600' 
                          : 'text-secondary-700 hover:text-primary-700 hover:bg-secondary-50'
                        }
                      `}
                    >
                      <item.icon
                        className={`h-6 w-6 shrink-0 ${
                          isActive ? 'text-primary-600' : 'text-secondary-400 group-hover:text-primary-600'
                        }`}
                        aria-hidden="true"
                      />
                      {item.name}
                    </button>
                  </li>
                );
              })}
            </ul>
          </li>

          {/* Bottom section */}
          <li className="mt-auto">
            <div className="border-t border-secondary-200 pt-4">
              <button className="group flex w-full gap-x-3 rounded-md p-2 text-sm leading-6 font-semibold text-secondary-700 hover:text-primary-700 hover:bg-secondary-50 transition-all duration-200">
                <Settings className="h-6 w-6 shrink-0 text-secondary-400 group-hover:text-primary-600" />
                Settings
              </button>
              <button className="group flex w-full gap-x-3 rounded-md p-2 text-sm leading-6 font-semibold text-secondary-700 hover:text-error-700 hover:bg-error-50 transition-all duration-200">
                <LogOut className="h-6 w-6 shrink-0 text-secondary-400 group-hover:text-error-600" />
                Sign Out
              </button>
            </div>
          </li>
        </ul>
      </nav>
    </div>
  );
}
