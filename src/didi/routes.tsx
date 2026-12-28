import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { Navigate, Route, Routes, useLocation, type Location } from 'react-router-dom';
import { useAccount, useDidi, type Account } from './store';
import Home from './screens/home/Home';
import { to } from './paths';

type Loader = () => Promise<{ default: ComponentType }>;
const loaders: Loader[] = [];
function page(l: Loader): LazyExoticComponent<ComponentType> {
  loaders.push(l);
  return lazy(l);
}
export function prefetchDidi() {
  loaders.forEach((l) => l().catch(() => undefined));
}

const Welcome = page(() => import('./screens/onboarding/Welcome'));
const ChooseRole = page(() => import('./screens/onboarding/ChooseRole'));
const ChooseLanguage = page(() => import('./screens/onboarding/ChooseLanguage'));
const SignUp = page(() => import('./screens/onboarding/SignUp'));
const SignUpOtp = page(() => import('./screens/onboarding/SignUpOtp'));
const CreateUserId = page(() => import('./screens/onboarding/CreateUserId'));
const CreatePassword = page(() => import('./screens/onboarding/CreatePassword'));
const Setup = page(() => import('./screens/onboarding/Setup'));
const Submitted = page(() => import('./screens/onboarding/Submitted'));
const Login = page(() => import('./screens/onboarding/Login'));
const LoginOtp = page(() => import('./screens/onboarding/LoginOtp'));
const Forgot = page(() => import('./screens/onboarding/Forgot'));
const Notifications = page(() => import('./screens/notifications/Notifications'));
const Tasks = page(() => import('./screens/tasks/Tasks'));
const TaskDetail = page(() => import('./screens/tasks/TaskDetail'));
const NewEvent = page(() => import('./screens/events/NewEvent'));
const TaskEvent = page(() => import('./screens/events/EventDetail'));
const TaskHistory = page(() => import('./screens/tasks/TaskHistory'));
const AddProgress = page(() => import('./screens/tasks/AddProgress'));
const Cycles = page(() => import('./screens/collection/Cycles'));
const CycleDetail = page(() => import('./screens/collection/CycleDetail'));
const StepForm = page(() => import('./screens/collection/StepForm'));
const StepView = page(() => import('./screens/collection/StepView'));
const Bookings = page(() => import('./screens/bookings/Bookings'));
const BookingDetail = page(() => import('./screens/bookings/BookingDetail'));
const NewBooking = page(() => import('./screens/bookings/NewBooking'));
const OpBookings = page(() => import('./screens/operator/OpBookings'));
const OpBookingDetail = page(() => import('./screens/operator/OpBookingDetail'));
const JobVisit = page(() => import('./screens/operator/JobVisit'));
const Complaints = page(() => import('./screens/complaints/Complaints'));
const ComplaintDetail = page(() => import('./screens/complaints/ComplaintDetail'));
const NewComplaint = page(() => import('./screens/complaints/NewComplaint'));
const Feedback = page(() => import('./screens/complaints/Feedback'));
const Tickets = page(() => import('./screens/om/Tickets'));
const TicketDetail = page(() => import('./screens/om/TicketDetail'));
const ResolveTicket = page(() => import('./screens/om/ResolveTicket'));
const MarkAttendance = page(() => import('./screens/mtcc/MarkAttendance'));
const AttendanceHistory = page(() => import('./screens/mtcc/AttendanceHistory'));
const AttendanceDetails = page(() => import('./screens/mtcc/AttendanceDetails'));
const Farmers = page(() => import('./screens/farmers/Farmers'));
const FarmerDetail = page(() => import('./screens/farmers/FarmerDetail'));
const Attendance = page(() => import('./screens/attendance/Attendance'));
const MyQr = page(() => import('./screens/myqr/MyQr'));
const Transactions = page(() => import('./screens/transactions/Transactions'));
const TransactionDetail = page(() => import('./screens/transactions/TransactionDetail'));
/** Development only: every component for the Figma export (scripts/figma/capture-didi.cjs). */
const FigmaKit = import.meta.env.DEV ? lazy(() => import('./screens/system/FigmaKit')) : null;
const LandTagging = page(() => import('./screens/farmers/LandTagging'));
const LandCrops = page(() => import('./screens/farmers/LandCrops'));
const Weather = page(() => import('./screens/weather/Weather'));
const DidiDetail = page(() => import('./screens/fm/DidiDetail'));
const EventDetail = page(() => import('./screens/fm/EventDetail'));
const Didis = page(() => import('./screens/fm/Didis'));
const AddFarmer = page(() => import('./screens/fm/AddFarmer'));
const FarmerSetup = page(() => import('./screens/fm/FarmerSetup'));
const ScanQr = page(() => import('./screens/fm/ScanQr'));
const AddBankAccount = page(() => import('./screens/transactions/AddBankAccount'));
const Leaderboard = page(() => import('./screens/leaderboard/Leaderboard'));
const Profile = page(() => import('./screens/profile/Profile'));
const MyProfile = page(() => import('./screens/profile/MyProfile'));
const Language = page(() => import('./screens/profile/Language'));
const Password = page(() => import('./screens/profile/Password'));
const Info = page(() => import('./screens/profile/Info'));
const Faqs = page(() => import('./screens/profile/Faqs'));
const Contact = page(() => import('./screens/profile/Contact'));

function RootRedirect() {
  const session = useDidi((s) => s.session);
  if (!session.onboarded) return <Navigate to={to('/welcome')} replace />;
  if (!session.signedIn) return <Navigate to={to('/login')} replace />;
  return <Navigate to={to('/home')} replace />;
}

function RequireAuth({ children }: { children: JSX.Element }) {
  const signedIn = useDidi((s) => s.session.signedIn);
  const mtcc = useAccount() === 'mtcc';
  const path = useLocation().pathname;
  if (!signedIn) return <Navigate to={to('/')} replace />;
  // MTCC only marks attendance: every other screen goes to Home.
  if (mtcc && !['/home', '/attendance', '/profile', '/notifications'].some((p) => path === to(p) || path.startsWith(`${to(p)}/`))) return <Navigate to={to('/home')} replace />;
  return children;
}
/** Attendance is the same path for every role; MTCC marks it on its own page. */
const AttendanceFor = () => (useAccount() === 'mtcc' ? <MarkAttendance /> : <Attendance />);
/** Bookings are the same paths for every role; the Farm Operator sees the ones assigned to him. */
function ForOperator({ screen, others }: { screen: JSX.Element; others: JSX.Element }) {
  return useAccount() === 'farm-operator' ? screen : others;
}
/** A screen only some roles have; anyone else goes to their Home. */
function Only({ roles, children }: { roles: Account[]; children: JSX.Element }) {
  return roles.includes(useAccount()) ? children : <Navigate to={to('/home')} replace />;
}
/** Complaints are raised by the Farm Operator and Farm Manager, and handled by O&M. */
const staffOnly = (el: JSX.Element) => authed(<Only roles={['farm-operator', 'farm-manager']}>{el}</Only>);
const mtccOnly = (el: JSX.Element) => authed(<Only roles={['mtcc']}>{el}</Only>);
const omOnly = (el: JSX.Element) => authed(<Only roles={['om']}>{el}</Only>);
const authed = (el: JSX.Element) => <RequireAuth>{el}</RequireAuth>;

export function DidiRoutes({ location }: { location: Location }) {
  return (
    <Routes location={location}>
      <Route path="/didi">
        <Route index element={<RootRedirect />} />
        <Route path="welcome" element={<Welcome />} />
        <Route path="welcome/role" element={<ChooseRole />} />
        <Route path="welcome/language" element={<ChooseLanguage />} />
        <Route path="login" element={<Login />} />
        <Route path="login/otp" element={<LoginOtp />} />
        <Route path="login/forgot" element={<Forgot />} />
        <Route path="signup" element={<SignUp />} />
        <Route path="signup/otp" element={<SignUpOtp />} />
        <Route path="signup/user-id" element={<CreateUserId />} />
        <Route path="signup/password" element={<CreatePassword />} />
        <Route path="setup/submitted" element={<Submitted />} />
        <Route path="setup/:step" element={<Setup />} />

        <Route path="home" element={authed(<Home />)} />
        <Route path="notifications" element={authed(<Notifications />)} />
        <Route path="tasks" element={authed(<Tasks />)} />
        <Route path="tasks/:id" element={authed(<TaskDetail />)} />
        <Route path="tasks/:id/events/new" element={authed(<NewEvent />)} />
        <Route path="tasks/:id/events/:event" element={authed(<TaskEvent />)} />
        <Route path="tasks/:id/history" element={authed(<TaskHistory />)} />
        <Route path="tasks/:id/progress" element={authed(<AddProgress />)} />
        <Route path="farmers" element={authed(<Farmers />)} />
        <Route path="farmers/new" element={authed(<AddFarmer />)} />
        <Route path="farmers/new/details/:step" element={authed(<FarmerSetup />)} />
        <Route path="didis" element={authed(<Didis />)} />
        <Route path="didis/:id" element={authed(<DidiDetail />)} />
        <Route path="didis/:id/events/:event" element={authed(<EventDetail />)} />
        <Route path="scan" element={authed(<ScanQr />)} />
        <Route path="farmers/:id/lands/tag" element={authed(<LandTagging />)} />
        <Route path="farmers/:id/lands/:land/crops" element={authed(<LandCrops />)} />
        <Route path="farmers/:id" element={authed(<FarmerDetail />)} />
        <Route path="farmers/:id/collection" element={authed(<Cycles />)} />
        <Route path="farmers/:id/collection/:cid" element={authed(<CycleDetail />)} />
        <Route path="farmers/:id/collection/:cid/:step" element={authed(<StepView />)} />
        <Route path="farmers/:id/collection/:cid/:step/edit" element={authed(<StepForm />)} />
        <Route path="bookings" element={authed(<ForOperator screen={<OpBookings />} others={<Bookings />} />)} />
        <Route path="bookings/new" element={authed(<NewBooking />)} />
        <Route path="bookings/:id" element={authed(<ForOperator screen={<OpBookingDetail />} others={<BookingDetail />} />)} />
        <Route path="bookings/:id/visit" element={authed(<ForOperator screen={<JobVisit />} others={<Navigate to={to('/bookings')} replace />} />)} />
        <Route path="complaints" element={staffOnly(<Complaints />)} />
        <Route path="complaints/new" element={staffOnly(<NewComplaint />)} />
        <Route path="complaints/:id" element={staffOnly(<ComplaintDetail />)} />
        <Route path="feedback" element={staffOnly(<Feedback />)} />
        <Route path="tickets" element={omOnly(<Tickets />)} />
        <Route path="tickets/:id" element={omOnly(<TicketDetail />)} />
        <Route path="tickets/:id/resolve" element={omOnly(<ResolveTicket />)} />
        <Route path="attendance" element={authed(<AttendanceFor />)} />
        <Route path="attendance/history" element={mtccOnly(<AttendanceHistory />)} />
        <Route path="attendance/:date" element={mtccOnly(<AttendanceDetails />)} />
        <Route path="qr" element={authed(<MyQr />)} />
        <Route path="transactions" element={authed(<Transactions />)} />
        <Route path="transactions/accounts/new" element={authed(<AddBankAccount />)} />
        <Route path="transactions/:id" element={authed(<TransactionDetail />)} />
        <Route path="leaderboard" element={authed(<Leaderboard />)} />
        <Route path="weather" element={authed(<Weather />)} />
        <Route path="weather/:date" element={authed(<Weather />)} />
        <Route path="profile" element={authed(<Profile />)} />
        <Route path="profile/me" element={authed(<MyProfile />)} />
        <Route path="profile/language" element={authed(<Language />)} />
        <Route path="profile/password" element={authed(<Password />)} />
        <Route path="profile/info/:doc" element={authed(<Info />)} />
        <Route path="profile/faqs" element={authed(<Faqs />)} />
        <Route path="profile/contact" element={authed(<Contact />)} />
        {FigmaKit && <Route path="figma-kit" element={<FigmaKit />} />}
        <Route path="*" element={<Navigate to={to('/')} replace />} />
      </Route>
    </Routes>
  );
}
