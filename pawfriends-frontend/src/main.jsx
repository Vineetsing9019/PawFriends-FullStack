import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'
import './PawFriends.css'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { AuthProvider } from './auth'
import { ToastProvider } from './toast'
import Layout from './components/Layout'
import Protected from './components/Protected'

import Home from './pages/Home'
import Pets from './pages/Pets'
import PetDetails from './pages/PetDetails'
import Adopted from './pages/Adopted'
import Stories from './pages/Stories'
import Login from './pages/Login'
import Register from './pages/Register'
import VerifyEmail from './pages/VerifyEmail'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import AdoptForm from './pages/AdoptForm'
import MyRequests from './pages/MyRequests'
import RequestDetails from './pages/RequestDetails'
import Favorites from './pages/Favorites'
import Notifications from './pages/Notifications'
import Profile from './pages/Profile'
import ChangePassword from './pages/ChangePassword'
import Dashboard from './pages/Dashboard'
import Rehome from './pages/Rehome'
import MyPets from './pages/MyPets'
import WriteStory from './pages/WriteStory'
import Contact from './pages/Contact'
import { About, HowItWorks, CareTips, Faq, Privacy, NotFound } from './pages/Info'

import AdminLayout from './pages/admin/AdminLayout'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminPets from './pages/admin/AdminPets'
import AdminPetForm from './pages/admin/AdminPetForm'
import AdminListings from './pages/admin/AdminListings'
import AdminRequests from './pages/admin/AdminRequests'
import AdminRequestDetails from './pages/admin/AdminRequestDetails'
import AdminUsers from './pages/admin/AdminUsers'
import AdminCategories from './pages/admin/AdminCategories'
import AdminMessages from './pages/admin/AdminMessages'
import AdminStories from './pages/admin/AdminStories'

// Every page of the app. <Protected> = login needed. adminOnly = admin only.
const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      // open to everyone
      { index: true, element: <Home /> },
      { path: 'pets', element: <Pets /> },
      { path: 'pets/:id', element: <PetDetails /> },
      { path: 'adopted', element: <Adopted /> },
      { path: 'stories', element: <Stories /> },
      { path: 'about', element: <About /> },
      { path: 'how-it-works', element: <HowItWorks /> },
      { path: 'care-tips', element: <CareTips /> },
      { path: 'faq', element: <Faq /> },
      { path: 'privacy', element: <Privacy /> },
      { path: 'contact', element: <Contact /> },
      { path: 'rehome', element: <Rehome /> },
      { path: 'login', element: <Login /> },
      { path: 'register', element: <Register /> },
      { path: 'verify-email', element: <VerifyEmail /> },
      { path: 'forgot-password', element: <ForgotPassword /> },
      { path: 'reset-password', element: <ResetPassword /> },

      // login needed
      { path: 'dashboard', element: <Protected><Dashboard /></Protected> },
      { path: 'adopt/:id', element: <Protected><AdoptForm /></Protected> },
      { path: 'my-requests', element: <Protected><MyRequests /></Protected> },
      { path: 'my-requests/:id', element: <Protected><RequestDetails /></Protected> },
      { path: 'favorites', element: <Protected><Favorites /></Protected> },
      { path: 'notifications', element: <Protected><Notifications /></Protected> },
      { path: 'profile', element: <Protected><Profile /></Protected> },
      { path: 'change-password', element: <Protected><ChangePassword /></Protected> },
      { path: 'my-pets', element: <Protected><MyPets /></Protected> },
      { path: 'write-story', element: <Protected><WriteStory /></Protected> },

      // admin only
      {
        path: 'admin',
        element: <Protected adminOnly><AdminLayout /></Protected>,
        children: [
          { index: true, element: <AdminDashboard /> },
          { path: 'pets', element: <AdminPets /> },
          { path: 'pets/new', element: <AdminPetForm /> },
          { path: 'pets/:id/edit', element: <AdminPetForm /> },
          { path: 'listings', element: <AdminListings /> },
          { path: 'requests', element: <AdminRequests /> },
          { path: 'requests/:id', element: <AdminRequestDetails /> },
          { path: 'users', element: <AdminUsers /> },
          { path: 'categories', element: <AdminCategories /> },
          { path: 'messages', element: <AdminMessages /> },
          { path: 'stories', element: <AdminStories /> },
        ],
      },
      { path: '*', element: <NotFound /> },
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
