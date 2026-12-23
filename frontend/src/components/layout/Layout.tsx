import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './Navbar';
import BottomNav from './BottomNav';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useAppSelector, useAppDispatch } from '@/store/hooks';
import { selectSidebarOpen } from '@/store/selectors/uiSelectors';
import { toggleSidebar } from '@/store/slices/uiSlice';

const Layout: React.FC = () => {
  const isMobile = useIsMobile();
  const dispatch = useAppDispatch();
  const sidebarOpen = useAppSelector(selectSidebarOpen);

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Sidebar - desktop expanded, mobile drawer */}
      <Sidebar
        open={sidebarOpen}
        onToggle={() => dispatch(toggleSidebar())}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar onToggleSidebar={() => dispatch(toggleSidebar())} />
        <main className="flex-1 min-w-0 relative overflow-y-auto pb-16 md:pb-0">
          <Outlet />
        </main>
      </div>

      {/* Bottom Nav - mobile only */}
      {isMobile && <BottomNav />}
    </div>
  );
};

export default Layout;