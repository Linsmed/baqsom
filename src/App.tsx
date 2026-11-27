import { lazy, Suspense } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { Title } from './components/ui';

const pick = <K extends string>(load: () => Promise<Record<K, React.ComponentType>>, k: K) =>
  lazy(() => load().then((m) => ({ default: m[k] })));

const info = () => import('./pages/Info');
const Home = pick(() => import('./pages/Home'), 'Home');
const Rooms = pick(info, 'Rooms');
const Amenities = pick(info, 'Amenities');
const Restaurant = pick(info, 'Restaurant');
const Events = pick(info, 'Events');
const Gallery = pick(info, 'Gallery');
const Offers = pick(info, 'Offers');
const Faq = pick(info, 'Faq');
const Contact = pick(info, 'Contact');
const Directions = pick(info, 'Directions');
const Privacy = pick(info, 'Privacy');
const Group = pick(info, 'Group');
const Book = pick(() => import('./pages/Book'), 'Book');
const Confirmation = pick(() => import('./pages/Book'), 'Confirmation');
const Manage = pick(() => import('./pages/Manage'), 'Manage');
const Pay = pick(() => import('./pages/Pay'), 'Pay');
const Receipt = pick(() => import('./pages/Pay'), 'Receipt');
const Staff = pick(() => import('./pages/Staff'), 'Staff');
const Stay = pick(() => import('./pages/Stay'), 'Stay');
const Kiosk = pick(() => import('./pages/Stay'), 'Kiosk');
const Shell = pick(() => import('./pages/staff/Shell'), 'Shell');
const fd = () => import('./pages/staff/FrontDesk');
const ops = () => import('./pages/staff/Ops');
const adm = () => import('./pages/staff/Admin');
const Calendar = pick(fd, 'Calendar'); const RoomBoard = pick(fd, 'RoomBoard'); const Bookings = pick(fd, 'Bookings'); const BookingDetail = pick(fd, 'BookingDetail');
const Guests = pick(fd, 'Guests'); const NightAudit = pick(fd, 'NightAudit'); const Corporate = pick(fd, 'Corporate');
const Tasks = pick(ops, 'Tasks'); const LostFound = pick(ops, 'LostFound'); const Pos = pick(ops, 'Pos'); const Kitchen = pick(ops, 'Kitchen');
const MenuAdmin = pick(ops, 'MenuAdmin'); const Sales = pick(ops, 'Sales'); const Tickets = pick(ops, 'Tickets');
const Messages = pick(adm, 'Messages'); const AuditLog = pick(adm, 'AuditLog'); const Feedback = pick(adm, 'Feedback'); const Inventory = pick(adm, 'Inventory'); const StaffPage = pick(adm, 'StaffPage');

const sm = () => import('./pages/Smart');
const MyRoom = pick(sm, 'MyRoom'); const SmartRooms = pick(sm, 'SmartRooms');
const Login = pick(() => import('./pages/Login'), 'Login');
const Facilities = pick(() => import('./pages/staff/Facilities'), 'Facilities'); const Insights = pick(() => import('./pages/staff/Insights'), 'Insights');
const ex = () => import('./pages/staff/Extras');
const Handovers = pick(ex, 'Handovers'); const Pricing = pick(ex, 'Pricing'); const Channels = pick(ex, 'Channels'); const Marketing = pick(ex, 'Marketing'); const Reviews = pick(ex, 'Reviews');

const NotFound = () => (
  <div><Title>Page not found</Title><Link to="/" className="btn-primary">Back to home</Link></div>
);

export default function App() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-ink-muted">Loading…</div>}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/rooms" element={<Rooms />} />
          <Route path="/amenities" element={<Amenities />} />
          <Route path="/restaurant" element={<Restaurant />} />
          <Route path="/events" element={<Events />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/offers" element={<Offers />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/directions" element={<Directions />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/group" element={<Group />} />
          <Route path="/book" element={<Book />} />
          <Route path="/confirmation/:ref" element={<Confirmation />} />
          <Route path="/manage" element={<Manage />} />
          <Route path="/pay/:ref" element={<Pay />} />
          <Route path="/receipt/:ref/:pid" element={<Receipt />} />
          <Route path="/stay" element={<Stay />} />
          <Route path="/kiosk" element={<Kiosk />} />
          <Route path="/myroom" element={<MyRoom />} />
          <Route path="/login" element={<Login />} />
          <Route path="/staff" element={<Shell />}>
            <Route index element={<Staff />} />
            <Route path="calendar" element={<Calendar />} /><Route path="rooms" element={<RoomBoard />} />
            <Route path="bookings" element={<Bookings />} /><Route path="booking/:ref" element={<BookingDetail />} />
            <Route path="guests" element={<Guests />} /><Route path="corporate" element={<Corporate />} /><Route path="nightaudit" element={<NightAudit />} />
            <Route path="messages" element={<Messages />} /><Route path="tasks" element={<Tasks />} /><Route path="lostfound" element={<LostFound />} />
            <Route path="pos" element={<Pos />} /><Route path="kitchen" element={<Kitchen />} /><Route path="menu" element={<MenuAdmin />} /><Route path="sales" element={<Sales />} />
            <Route path="tickets" element={<Tickets />} /><Route path="inventory" element={<Inventory />} /><Route path="staff" element={<StaffPage />} />
            <Route path="feedback" element={<Feedback />} /><Route path="audit" element={<AuditLog />} />
            <Route path="smartrooms" element={<SmartRooms />} /><Route path="facilities" element={<Facilities />} /><Route path="insights" element={<Insights />} />
            <Route path="handovers" element={<Handovers />} /><Route path="pricing" element={<Pricing />} /><Route path="channels" element={<Channels />} /><Route path="marketing" element={<Marketing />} /><Route path="reviews" element={<Reviews />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
