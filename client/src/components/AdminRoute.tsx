import { useEffect, type ComponentType } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/context/AuthContext';

export default function AdminRoute({ component: Component }: { component: ComponentType }) {
  const { user, isAdmin, loading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) {
      setLocation(user ? '/dashboard' : '/login');
    }
  }, [user, isAdmin, loading, setLocation]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a1628]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent" />
      </div>
    );
  }

  if (!user || !isAdmin) return null;

  return <Component />;
}
