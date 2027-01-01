import React from 'react';
import { Link } from 'react-router-dom';

const NotFound: React.FC = () => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center">
        <h1 className="mb-4 font-display font-medium text-6xl text-foreground">404</h1>
        <h2 className="mb-2 text-xl font-medium text-foreground">Page not found</h2>
        <p className="mb-8 text-sm text-muted-foreground">
          The page you're looking for doesn't exist.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors hover:bg-muted"
        >
          <span>←</span> Go home
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
