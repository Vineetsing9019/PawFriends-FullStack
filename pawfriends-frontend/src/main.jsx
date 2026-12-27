import { StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/nunito/latin-400.css'
import '@fontsource/nunito/latin-600.css'
import '@fontsource/nunito/latin-700.css'
import 'bootstrap/dist/css/bootstrap.min.css'
// Bootstrap is used for its CSS only: the phone menu, the two small menus and the FAQ open and close with
// a few lines of React (Layout.jsx, Info.jsx), so Bootstrap's JavaScript and Popper are not downloaded.
import './PawFriends.css'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { AuthProvider } from './auth'
import { ToastProvider } from './toast'
import { wakeServer } from './api'
import Layout from './components/Layout'
import Protected from './components/Protected'
import Loading from './components/Loading'
import lazyPage from './components/core/lazyPage'
import PageError from './components/core/PageError'
import { reloadOnce } from './components/core/chunkReload'

// Home and the pet list load with the app; every other page loads the first time it is opened.
import Home from './pages/Home'
import Pets from './pages/Pets'

const PetDetails = lazyPage(() => import('./pages/PetDetails'))
const Adopted = lazyPage(() => import('./pages/Adopted'))
const Stories = lazyPage(() => import('./pages/Stories'))
const Login = lazyPage(() => import('./pages/Login'))
const Register = lazyPage(() => import('./pages/Register'))
const VerifyEmail = lazyPage(() => import('./pages/VerifyEmail'))
const ForgotPassword = lazyPage(() => import('./pages/ForgotPassword'))
const ResetPassword = lazyPage(() => import('./pages/ResetPassword'))
const AdoptForm = lazyPage(() => import('./pages/AdoptForm'))
const MyRequests = lazyPage(() => import('./pages/MyRequests'))
const RequestDetails = lazyPage(() => import('./pages/RequestDetails'))
const Favorites = lazyPage(() => import('./pages/Favorites'))
const Notifications = lazyPage(() => import('./pages/Notifications'))
const Profile = lazyPage(() => import('./pages/Profile'))
const ChangePassword = lazyPage(() => import('./pages/ChangePassword'))
const Dashboard = lazyPage(() => import('./pages/Dashboard'))
const Rehome = lazyPage(() => import('./pages/Rehome'))
const MyPets = lazyPage(() => import('./pages/MyPets'))
const WriteStory = lazyPage(() => import('./pages/WriteStory'))
const Contact = lazyPage(() => import('./pages/Contact'))
const info = () => import('./pages/Info')
const About = lazyPage(info, m => m.About)
const HowItWorks = lazyPage(info, m => m.HowItWorks)
const CareTips = lazyPage(info, m => m.CareTips)
const Faq = lazyPage(info, m => m.Faq)
const Privacy = lazyPage(info, m => m.Privacy)
const NotFound = lazyPage(info, m => m.NotFound)

// all admin pages come in one file (admin.js), only for admins
const admin = () => import('./pages/admin')
const AdminLayout = lazyPage(admin, m => m.AdminLayout)
const AdminDashboard = lazyPage(admin, m => m.AdminDashboard)
const AdminPets = lazyPage(admin, m => m.AdminPets)
const AdminPetForm = lazyPage(admin, m => m.AdminPetForm)
const AdminListings = lazyPage(admin, m => m.AdminListings)
const AdminRequests = lazyPage(admin, m => m.AdminRequests)
const AdminRequestDetails = lazyPage(admin, m => m.AdminRequestDetails)
const AdminUsers = lazyPage(admin, m => m.AdminUsers)
const AdminCategories = lazyPage(admin, m => m.AdminCategories)
const AdminMessages = lazyPage(admin, m => m.AdminMessages)
const AdminStories = lazyPage(admin, m => m.AdminStories)

// A page's files (its CSS or the parts it shares with other pages) failed to download, most often because a
// new version was published while this tab was open: reload once to get the new file names (see chunkReload.js).
window.addEventListener('vite:preloadError', event => {
  if (reloadOnce()) event.preventDefault();   // otherwise the error goes on to the page's "did not load" card
});

// Start waking the free server as soon as the site opens, so it is (nearly) awake by the first click
wakeServer();

// a lazy page inside a light "Loading" while its file downloads
const page = el => <Suspense fallback={<Loading />}>{el}</Suspense>;

// Every page of the app. <Protected> = login needed. adminOnly = admin only.
// errorElement: a page that crashes or cannot be downloaded shows a friendly card (PageError) inside the
// normal layout, so the menu still works; the outer one is for the rare case that the layout itself fails.
const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    errorElement: <PageError standalone />,
    children: [{ errorElement: <PageError />, children: [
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
    ] }],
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
