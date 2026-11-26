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
          <Route path="/staff" element={<Staff />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
