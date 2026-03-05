import { createBrowserRouter } from 'react-router';
import HomePage from './pages/HomePage';
import StoryDetailPage from './pages/StoryDetailPage';
import CompletionPage from './pages/CompletionPage';
import DataDashboard from './pages/DataDashboard';
import AnswerDetailsPage from './pages/AnswerDetailsPage';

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
  {
    path: '/dashboard/answers',
    Component: AnswerDetailsPage,
  },
]);