import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/nunito/latin-400.css'
import '@fontsource/nunito/latin-600.css'
import '@fontsource/nunito/latin-700.css'
import 'bootstrap/dist/css/bootstrap.min.css'
// only the Bootstrap parts the site uses: the phone menu / FAQ (collapse) and the menus (dropdown)
import 'bootstrap/js/dist/collapse'
import 'bootstrap/js/dist/dropdown'
import './PawFriends.css'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { AuthProvider } from './auth'
import { ToastProvider } from './toast'
import { wakeServer } from './api'
import Layout from './components/Layout'
import Protected from './components/Protected'
import Loading from './components/Loading'

// Home and the pet list load with the app; every other page loads the first time it is opened.
import Home from './pages/Home'
import Pets from './pages/Pets'

const PetDetails = lazy(() => import('./pages/PetDetails'))
const Adopted = lazy(() => import('./pages/Adopted'))
const Stories = lazy(() => import('./pages/Stories'))
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
const AdoptForm = lazy(() => import('./pages/AdoptForm'))
const MyRequests = lazy(() => import('./pages/MyRequests'))
const RequestDetails = lazy(() => import('./pages/RequestDetails'))
const Favorites = lazy(() => import('./pages/Favorites'))
const Notifications = lazy(() => import('./pages/Notifications'))
const Profile = lazy(() => import('./pages/Profile'))
const ChangePassword = lazy(() => import('./pages/ChangePassword'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Rehome = lazy(() => import('./pages/Rehome'))
const MyPets = lazy(() => import('./pages/MyPets'))
const WriteStory = lazy(() => import('./pages/WriteStory'))
const Contact = lazy(() => import('./pages/Contact'))
const info = () => import('./pages/Info')
const About = lazy(() => info().then(m => ({ default: m.About })))
const HowItWorks = lazy(() => info().then(m => ({ default: m.HowItWorks })))
const CareTips = lazy(() => info().then(m => ({ default: m.CareTips })))
const Faq = lazy(() => info().then(m => ({ default: m.Faq })))
const Privacy = lazy(() => info().then(m => ({ default: m.Privacy })))
const NotFound = lazy(() => info().then(m => ({ default: m.NotFound })))

// all admin pages come in one file (admin.js), only for admins
const admin = () => import('./pages/admin')
const AdminLayout = lazy(() => admin().then(m => ({ default: m.AdminLayout })))
const AdminDashboard = lazy(() => admin().then(m => ({ default: m.AdminDashboard })))
const AdminPets = lazy(() => admin().then(m => ({ default: m.AdminPets })))
const AdminPetForm = lazy(() => admin().then(m => ({ default: m.AdminPetForm })))
const AdminListings = lazy(() => admin().then(m => ({ default: m.AdminListings })))
const AdminRequests = lazy(() => admin().then(m => ({ default: m.AdminRequests })))
const AdminRequestDetails = lazy(() => admin().then(m => ({ default: m.AdminRequestDetails })))
const AdminUsers = lazy(() => admin().then(m => ({ default: m.AdminUsers })))
const AdminCategories = lazy(() => admin().then(m => ({ default: m.AdminCategories })))
const AdminMessages = lazy(() => admin().then(m => ({ default: m.AdminMessages })))
const AdminStories = lazy(() => admin().then(m => ({ default: m.AdminStories })))

// Start waking the free server as soon as the site opens, so it is (nearly) awake by the first click
wakeServer();

// a lazy page inside a light "Loading" while its file downloads
const page = el => <Suspense fallback={<Loading />}>{el}</Suspense>;

// Every page of the app. <Protected> = login needed. adminOnly = admin only.
const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      // open to everyone
      { index: true, element: <Home /> },
      { path: 'pets', element: <Pets /> },
      { path: 'pets/:id', element: page(<PetDetails />) },
      { path: 'adopted', element: page(<Adopted />) },
      { path: 'stories', element: page(<Stories />) },
      { path: 'about', element: page(<About />) },
      { path: 'how-it-works', element: page(<HowItWorks />) },
      { path: 'care-tips', element: page(<CareTips />) },
      { path: 'faq', element: page(<Faq />) },
      { path: 'privacy', element: page(<Privacy />) },
      { path: 'contact', element: page(<Contact />) },
      { path: 'rehome', element: page(<Rehome />) },
      { path: 'login', element: page(<Login />) },
      { path: 'register', element: page(<Register />) },
      { path: 'verify-email', element: page(<VerifyEmail />) },
      { path: 'forgot-password', element: page(<ForgotPassword />) },
      { path: 'reset-password', element: page(<ResetPassword />) },

      // login needed
      { path: 'dashboard', element: <Protected>{page(<Dashboard />)}</Protected> },
      { path: 'adopt/:id', element: <Protected>{page(<AdoptForm />)}</Protected> },
      { path: 'my-requests', element: <Protected>{page(<MyRequests />)}</Protected> },
      { path: 'my-requests/:id', element: <Protected>{page(<RequestDetails />)}</Protected> },
      { path: 'favorites', element: <Protected>{page(<Favorites />)}</Protected> },
      { path: 'notifications', element: <Protected>{page(<Notifications />)}</Protected> },
      { path: 'profile', element: <Protected>{page(<Profile />)}</Protected> },
      { path: 'change-password', element: <Protected>{page(<ChangePassword />)}</Protected> },
      { path: 'my-pets', element: <Protected>{page(<MyPets />)}</Protected> },
      { path: 'write-story', element: <Protected>{page(<WriteStory />)}</Protected> },

      // admin only
      {
        path: 'admin',
        element: <Protected adminOnly>{page(<AdminLayout />)}</Protected>,
        children: [
          { index: true, element: page(<AdminDashboard />) },
          { path: 'pets', element: page(<AdminPets />) },
          { path: 'pets/new', element: page(<AdminPetForm />) },
          { path: 'pets/:id/edit', element: page(<AdminPetForm />) },
          { path: 'listings', element: page(<AdminListings />) },
          { path: 'requests', element: page(<AdminRequests />) },
          { path: 'requests/:id', element: page(<AdminRequestDetails />) },
          { path: 'users', element: page(<AdminUsers />) },
          { path: 'categories', element: page(<AdminCategories />) },
          { path: 'messages', element: page(<AdminMessages />) },
          { path: 'stories', element: page(<AdminStories />) },
        ],
      },
      { path: '*', element: page(<NotFound />) },
    ],
  },
], { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' });

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </AuthProvider>
  </StrictMode>
)
