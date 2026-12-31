import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import Footer from './Footer';

export default function MainLayout() {
  return (
    <div className="flex min-h-screen bg-paper text-ink">
      <Sidebar />
      <main className="flex-1 flex flex-col">
        <Outlet context={{ layout: 'sidebar' }} />
      </main>
      <Footer />
    </div>
  );
}
