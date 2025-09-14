

import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { User } from '@/api/entities';
import { Send, Users, UserMinus, LogOut, ShieldCheck, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const [userRole, setUserRole] = useState(null);

  useEffect(() => {
    const fetchUserRole = async () => {
      try {
        const currentUser = await User.me();
        setUserRole(currentUser.role);
      } catch (error) {
        setUserRole(null); // Not logged in
      }
    };
    fetchUserRole();
  }, []);
  
  const adminNavigationItems = [
    { title: 'ניהול ושליחה', url: createPageUrl('Admin'), icon: Send },
    { title: 'רשימת נרשמים', url: createPageUrl('Subscribers'), icon: Users },
    { title: 'הסרה מהרשימה', url: createPageUrl('Unsubscribe'), icon: UserMinus },
    { title: 'דוחות', url: createPageUrl('Reports'), icon: BarChart3 },
  ];

  const handleLogout = async () => {
    await User.logout();
    window.location.href = createPageUrl('Home'); // Redirect to home after logout
  };

  // Logic to decide if the admin sidebar should be shown
  const adminPages = ['Admin', 'Subscribers', 'Reports'];
  // The 'Unsubscribe' page should look the same for admins and users, so it's not in the list.
  const showAdminSidebar = userRole === 'admin' && adminPages.includes(currentPageName);

  // If not showing the admin sidebar, we render a simpler public layout
  if (!showAdminSidebar) {
    return (
      <div className="relative min-h-screen flex flex-col text-[#2d2d2d] bg-[var(--bg)]" style={{ fontFamily: "'Assistant', sans-serif" }} dir="rtl">
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Assistant:wght@300;400;600&family=Noto+Serif+Hebrew:wght@700&display=swap');
          :root {
            --bg: #fdfce7;
            --panel: #fdfce7;
            --text: #2d2d2d;
            --muted: #6b7280;
            --line: #e5e7eb;
            --btn: #f3f4f6;
            --btn-h: #e5e7eb;
            --accent: #dcfce7;
            --accent-text: #166534;
            --danger: #ef4444;
          }
          .torah-font {
            font-family: 'Noto Serif Hebrew', serif;
          }
          .logo-clean {
            mix-blend-mode: multiply;
            filter: contrast(1.2) saturate(1.1);
            background: transparent;
          }
          .logo-link {
            display: block;
          }
          .logo-link:hover {
            background: transparent !important;
          }
          .logo-link:hover .logo-clean {
            mix-blend-mode: multiply;
            filter: contrast(1.2) saturate(1.1);
            background: transparent;
          }
        `}</style>

        {userRole === 'admin' && (
          <div className="absolute top-4 left-4 z-10">
            <Link to={createPageUrl('Admin')}>
              <Button style={{ backgroundColor: '#c69fd5' }} className="hover:opacity-90 text-white shadow-md">
                <ShieldCheck className="ml-2 h-4 w-4" />
                פאנל ניהול
              </Button>
            </Link>
          </div>
        )}

        <header className="p-4 flex justify-center items-center">
            <Link to={createPageUrl('Home')} className="logo-link flex flex-col items-center justify-center text-center p-2 cursor-pointer">
                <div className="flex justify-center items-center">
                    <img 
                      src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68bdccd3e3ddd45f30392fcc/0951f6cb4_.png" 
                      alt="לוגו שובה ישראל" 
                      className="w-56 h-56 object-contain logo-clean"
                    />
                </div>
                <div className="mt-4 text-center">
                  <h1 className="text-3xl font-bold text-[var(--text)] torah-font">פרשת השבוע</h1>
                  <p className="text-lg mt-1 torah-font" style={{ color: '#c69fd5' }}>האדמו״ר רבי יאשיהו יוסף פינטו שליט״א</p>
                </div>
            </Link>
        </header>
        <main className="flex-1 overflow-auto">
            <div className="p-4 md:p-8">
              {children}
            </div>
        </main>
      </div>
    );
  }

  // This is the layout for admin pages
  return (
    <div className="min-h-screen flex flex-col md:flex-row text-[#2d2d2d] bg-[var(--bg)]" style={{ fontFamily: "'Assistant', sans-serif" }} dir="rtl">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Assistant:wght@300;400;600&family=Noto+Serif+Hebrew:wght@700&display=swap');
        :root {
          --bg: #fdfce7;
          --panel: #fdfce7;
          --text: #2d2d2d;
          --muted: #6b7280;
          --line: #e5e7eb;
          --btn: #f3f4f6;
          --btn-h: #e5e7eb;
          --accent: #dcfce7;
          --accent-text: #166534;
          --danger: #ef4444;
        }
        .torah-font {
          font-family: 'Noto Serif Hebrew', serif;
        }
        .logo-clean {
          mix-blend-mode: multiply;
          filter: contrast(1.2) saturate(1.1);
          background: transparent;
        }
        .logo-link {
          display: block;
        }
        .logo-link:hover {
          background: transparent !important;
        }
        .logo-link:hover .logo-clean {
          mix-blend-mode: multiply;
          filter: contrast(1.2) saturate(1.1);
          background: transparent;
        }
      `}</style>
      
      {/* Sidebar for Admin */}
      <aside className="w-full md:w-72 shrink-0 p-4">
        <div className="bg-[var(--panel)] bg-opacity-30 border border-gray-300 rounded-lg shadow-lg h-full p-4 flex flex-col">
          <Link to={createPageUrl('Home')} className="logo-link flex flex-col items-center justify-center text-center p-2 mb-6 cursor-pointer">
            <div className="flex justify-center items-center">
                <img 
                  src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68bdccd3e3ddd45f30392fcc/0951f6cb4_.png" 
                  alt="לוגו שובה ישראל" 
                  className="w-56 h-56 object-contain logo-clean"
                />
            </div>
            <div className="mt-4 text-center">
              <h1 className="text-3xl font-bold text-[var(--text)] torah-font">פרשת השבוע</h1>
              <p className="text-lg mt-1 torah-font" style={{ color: '#c69fd5' }}>האדמו״ר רבי יאשיהו יוסף פינטו שליט״א</p>
            </div>
          </Link>
          
          <nav className="grid grid-cols-1 gap-2">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-2 pt-4 pb-2">תפריט ניהול</h3>
              {adminNavigationItems.map((item) => {
                const isActive = location.pathname === item.url;
                return (
                  <Link
                    key={item.title}
                    to={item.url}
                    className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg transition-colors duration-200 text-base font-medium border ${
                      isActive
                        ? 'bg-[var(--accent)] text-[var(--accent-text)] border-[var(--accent)]'
                        : 'bg-transparent border-gray-300 hover:bg-[var(--btn-h)] text-[var(--text)]'
                    }`}
                  >
                    <item.icon className="w-5 h-5" />
                    <span>{item.title}</span>
                  </Link>
                );
              })}
              
              {/* --- Logout Button --- */}
              <div className="border-t border-gray-300 my-4"></div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg transition-colors duration-200 text-base font-medium border border-gray-300 bg-transparent hover:bg-red-100 text-red-600"
              >
                <LogOut className="w-5 h-5" />
                <span>התנתק</span>
              </button>
            </nav>
        </div>
      </aside>
      
      {/* Main Content for Admin */}
      <main className="flex-1 overflow-auto">
        <div className="p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}

