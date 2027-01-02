# Animal Haven: front end (React)

The React app for [Animal Haven](../README.md), a free pet adoption website.

| | |
|---|---|
| Library | React 19 |
| Build tool | Vite |
| Routing | React Router 7 (`createBrowserRouter`) |
| Forms | React Hook Form (with validation messages) |
| Styling | Bootstrap 5 + `PawFriends.css` |
| Port | **5175** |

## Run
```bash
npm install
npm run dev
```
Open http://localhost:5175. The back end must be running on port 8085.

The API address is in `.env`:
```
VITE_API_URL=http://localhost:8085
```

Optional: `VITE_SUPPORT_WHATSAPP=<10-digit mobile>` shows "Chat with us on WhatsApp" on the Contact page (not set = no button). On GitHub Pages it comes from the repo variable `SUPPORT_WHATSAPP`. The WhatsApp links are in `src/whatsapp.js` (`npm test` checks them).

Build for production: `npm run build` (output in `dist/`).

## Folder structure
```
src/
├── main.jsx          all routes (public, user and admin)
├── api.js            fetch helper: adds the JWT token; on 401 it logs out and opens the login page
├── auth.jsx          AuthContext: logged-in user and token (saved in localStorage)
├── toast.jsx         small pop-up messages
├── PawFriends.css    custom styles
├── components/
│   ├── Layout.jsx        navbar, bell with count, footer
│   ├── Protected.jsx     only logged-in users (or only admin) can open a page
│   ├── PetCard.jsx       pet card with the "Already requested" tag and heart
│   ├── ShareButtons.jsx  WhatsApp, copy link, phone share
│   ├── WhatsAppLink.jsx  the one WhatsApp button (outlined, 44px), "Tell a friend"
│   ├── PetForm.jsx       add / edit pet with photo upload
│   ├── StatusBadge.jsx, ConfirmModal.jsx, Loading.jsx, Empty.jsx, PageTitle.jsx
└── pages/
    ├── Home, Pets, PetDetails, Adopted, Stories, Contact, Info (About, How it works, Care tips, FAQ, Privacy, 404)
    ├── Login, Register, VerifyEmail, ForgotPassword, ResetPassword
    ├── Dashboard, AdoptForm, MyRequests, RequestDetails, Favorites, Notifications,
    │   Profile, ChangePassword, Rehome, MyPets, WriteStory
    └── admin/  AdminLayout, AdminDashboard, AdminPets, AdminPetForm, AdminListings,
                AdminRequests, AdminRequestDetails, AdminUsers, AdminCategories,
                AdminMessages, AdminStories
```

## React concepts used
- **Components and props**: `PetCard`, `StatusBadge` and others are reused on many pages
- **useState / useEffect**: load data from the API when a page opens
- **Context API**: `AuthContext` shares the logged-in user with every page
- **React Router**: nested routes, `useParams` for `/pets/:id`, `useNavigate` after a form is sent
- **Protected routes**: user pages and admin pages check the login and the role
- **React Hook Form**: `register`, `handleSubmit`, error messages under each field
- **Responsive design**: Bootstrap grid; works on phones (tested at 390px width)
