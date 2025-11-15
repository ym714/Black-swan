/**
 * TDD: Routing tests for App.tsx
 * 
 * Requirements:
 * 1. /predictions route should exist and render Predictions component
 * 2. /picks route should NOT exist (removed)
 * 3. /crystal route should NOT exist (removed)
 * 4. /dashboard route should exist and render Dashboard component
 * 5. /passport route should exist and render Passport component
 * 6. / (root) should redirect to /dashboard
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AppRoutes from '../AppRoutes';

// Mock the page components
vi.mock('../pages/Dashboard', () => ({
  default: () => <div data-testid="dashboard">Dashboard</div>,
}));

vi.mock('../pages/Passport', () => ({
  default: () => <div data-testid="passport">Passport</div>,
}));

vi.mock('../pages/Predictions', () => ({
  default: () => <div data-testid="predictions">Predictions</div>,
}));

vi.mock('../pages/Picks', () => ({
  default: () => <div data-testid="picks">Picks</div>,
}));

vi.mock('../pages/Crystal', () => ({
  default: () => <div data-testid="crystal">Crystal</div>,
}));

describe('App Routing', () => {
  describe('Required routes', () => {
    it('should render Dashboard component at /dashboard', () => {
      render(
        <MemoryRouter initialEntries={['/dashboard']}>
          <AppRoutes />
        </MemoryRouter>
      );
      expect(screen.getByTestId('dashboard')).toBeInTheDocument();
    });

    it('should render Passport component at /passport', () => {
      render(
        <MemoryRouter initialEntries={['/passport']}>
          <AppRoutes />
        </MemoryRouter>
      );
      expect(screen.getByTestId('passport')).toBeInTheDocument();
    });

    it('should render Predictions component at /predictions', () => {
      render(
        <MemoryRouter initialEntries={['/predictions']}>
          <AppRoutes />
        </MemoryRouter>
      );
      expect(screen.getByTestId('predictions')).toBeInTheDocument();
    });

    it('should redirect root path (/) to /dashboard', () => {
      render(
        <MemoryRouter initialEntries={['/']}>
          <AppRoutes />
        </MemoryRouter>
      );
      // After redirect, Dashboard should be rendered
      expect(screen.getByTestId('dashboard')).toBeInTheDocument();
    });
  });

  describe('Removed routes', () => {
    it('should NOT render Picks component at /picks (route removed)', () => {
      render(
        <MemoryRouter initialEntries={['/picks']}>
          <AppRoutes />
        </MemoryRouter>
      );
      // Should not find Picks component
      expect(screen.queryByTestId('picks')).not.toBeInTheDocument();
      // Should show 404 or redirect to dashboard
      // In React Router v6, unmatched routes show nothing by default
      // We expect it to not render Picks
    });

    it('should NOT render Crystal component at /crystal (route removed)', () => {
      render(
        <MemoryRouter initialEntries={['/crystal']}>
          <AppRoutes />
        </MemoryRouter>
      );
      // Should not find Crystal component
      expect(screen.queryByTestId('crystal')).not.toBeInTheDocument();
    });
  });

  describe('Route structure', () => {
    it('should have exactly 4 active routes: /, /dashboard, /passport, /predictions', () => {
      // This test verifies the route structure
      // We'll check by trying to navigate to each route
      const routes = [
        { path: '/', expected: 'dashboard' },
        { path: '/dashboard', expected: 'dashboard' },
        { path: '/passport', expected: 'passport' },
        { path: '/predictions', expected: 'predictions' },
      ];

      routes.forEach(({ path, expected }) => {
        const { unmount } = render(
          <MemoryRouter initialEntries={[path]}>
            <AppRoutes />
          </MemoryRouter>
        );
        expect(screen.getByTestId(expected)).toBeInTheDocument();
        unmount();
      });
    });
  });
});

