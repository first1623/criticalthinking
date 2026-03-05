import { createBrowserRouter } from 'react-router';
import HomePage from './pages/HomePage';
import StoryDetailPage from './pages/StoryDetailPage';
import CompletionPage from './pages/CompletionPage';
import DataDashboard from './pages/DataDashboard';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: HomePage,
  },
  {
    path: '/story/:storyId',
    Component: StoryDetailPage,
  },
  {
    path: '/completion/:sessionId',
    Component: CompletionPage,
  },
  {
    path: '/dashboard',
    Component: DataDashboard,
  },
]);